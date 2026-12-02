import { useEffect, useMemo, useState } from 'react'
import { listarPredicciones } from '../api/ia'
import Aviso from '../components/Aviso'
import Buscador from '../components/Buscador'
import Encabezado from '../components/Encabezado'
import GraficoPrediccion from '../components/GraficoPrediccion'
import Icono from '../components/Icono'
import Kpi from '../components/Kpi'
import PrediccionTabla from '../components/PrediccionTabla'
import Tarjeta from '../components/Tarjeta'
import { erroresDeApi } from '../utils/errores'
import { formatearCantidad, formatearFechaHora } from '../utils/formato'
import { descargarArchivo, generarCsvCompra, fechaLocal } from '../utils/reporte'

const PLAZOS = [
  { valor: '', texto: 'Cualquier plazo' },
  { valor: '7', texto: 'Se agotan en 7 días' },
  { valor: '15', texto: 'Se agotan en 15 días' },
  { valor: '30', texto: 'Se agotan en 30 días' },
]

function ultimaPorProducto(lista) {
  const vistos = new Set()
  return lista.filter((prediccion) => {
    if (vistos.has(prediccion.producto)) return false
    vistos.add(prediccion.producto)
    return true
  })
}

export default function Prediccion() {
  const [plazo, setPlazo] = useState('')
  const [texto, setTexto] = useState('')
  const [version, setVersion] = useState(0)
  const [resultado, setResultado] = useState({ clave: null, items: [], error: '' })
  const clave = `${plazo}|${version}`

  useEffect(() => {
    const controlador = new AbortController()
    const params = plazo ? { dias_maximos: plazo } : {}
    listarPredicciones(params, controlador.signal).then(
      (items) => setResultado({ clave, items: ultimaPorProducto(items), error: '' }),
      (falla) => {
        if (controlador.signal.aborted) return
        setResultado({
          clave,
          items: [],
          error: erroresDeApi(falla).general || 'No se pudieron cargar las predicciones.',
        })
      },
    )
    return () => controlador.abort()
  }, [plazo, clave])

  const cargando = resultado.clave !== clave
  const { items, error } = resultado

  const visibles = useMemo(() => {
    const busqueda = texto.trim().toLowerCase()
    const filtradas = busqueda
      ? items.filter(
          (item) =>
            item.producto_codigo.toLowerCase().includes(busqueda) ||
            item.producto_nombre.toLowerCase().includes(busqueda),
        )
      : items
    return [...filtradas].sort((a, b) => a.dias_para_agotarse - b.dias_para_agotarse)
  }, [items, texto])

  const urgentes = items.filter((item) => item.dias_para_agotarse <= 7).length
  const unidades = items.reduce((suma, item) => suma + Number(item.cantidad_sugerida), 0)
  const calculado = items[0]?.fecha_calculo

  function descargarLista() {
    descargarArchivo(generarCsvCompra(visibles), `lista-de-compra-${fechaLocal()}.csv`, 'text/csv;charset=utf-8')
  }

  return (
    <>
      <Encabezado
        kicker="Predicción IA"
        titulo="Predicción de reposición"
        subtitulo="Sugerencias de compra según el historial de ventas."
      >
        <div className="reporte__exportar">
          <button
            type="button"
            className="boton boton--secundario"
            onClick={() => setVersion((previa) => previa + 1)}
            disabled={cargando}
          >
            {cargando ? 'Calculando…' : 'Recalcular'}
          </button>
          <button
            type="button"
            className="boton boton--principal"
            onClick={descargarLista}
            disabled={cargando || visibles.length === 0}
          >
            <Icono nombre="descargar" />
            Lista de compra
          </button>
        </div>
      </Encabezado>

      <main className="contenido">
        <section className="kpis">
          <Kpi
            etiqueta="Productos por reponer"
            valor={cargando ? '—' : items.length}
            detalle={calculado ? `Calculado ${formatearFechaHora(calculado)}` : undefined}
          />
          <Kpi etiqueta="Se agotan en 7 días" valor={cargando ? '—' : urgentes} alerta />
          <Kpi etiqueta="Unidades sugeridas" valor={cargando ? '—' : formatearCantidad(unidades)} />
        </section>

        <Tarjeta titulo="Productos más urgentes">
          {cargando && items.length === 0 ? (
            <p className="vacio">Cargando gráfico…</p>
          ) : (
            <GraficoPrediccion predicciones={visibles} />
          )}
        </Tarjeta>

        <Tarjeta>
          <div className="herramientas">
            <Buscador
              valor={texto}
              onCambiar={setTexto}
              placeholder="Buscar producto por código o nombre…"
              etiqueta="Buscar predicciones"
            />
            <select
              className="entrada herramientas__filtro"
              value={plazo}
              onChange={(evento) => setPlazo(evento.target.value)}
              aria-label="Plazo"
            >
              {PLAZOS.map((opcion) => (
                <option key={opcion.valor} value={opcion.valor}>
                  {opcion.texto}
                </option>
              ))}
            </select>
          </div>

          {error ? (
            <div className="vacio">
              <Aviso tipo="error">{error}</Aviso>
            </div>
          ) : cargando && items.length === 0 ? (
            <p className="vacio">Cargando predicciones…</p>
          ) : visibles.length === 0 ? (
            <div className="vacio">
              <h2>{texto.trim() || plazo ? 'Sin resultados' : 'Aún no hay predicciones'}</h2>
              <p>
                {texto.trim() || plazo
                  ? 'Ningún producto coincide con el filtro.'
                  : 'Las sugerencias aparecen cuando el sistema calcula la demanda con el historial de ventas.'}
              </p>
            </div>
          ) : (
            <PrediccionTabla predicciones={visibles} cargando={cargando} />
          )}
        </Tarjeta>
      </main>
    </>
  )
}
