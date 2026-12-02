import { useRef, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import { formatearCantidad } from '../utils/formato'

const DIAS_URGENTE = 7
const LIMITE = 8

function colorDias(dias) {
  if (dias <= DIAS_URGENTE) return '#b42318'
  if (dias <= DIAS_URGENTE * 2) return '#c47f0a'
  return '#1f7a3a'
}

export default function GraficoPrediccion({ predicciones }) {
  const lienzo = useRef(null)
  const [activo, setActivo] = useState(null)
  const datos = predicciones
    .filter((item) => Number(item.demanda_estimada) > 0 || item.dias_para_agotarse === 0)
    .slice(0, LIMITE)
    .map((item) => ({
      nombre: item.producto_nombre,
      dias: item.dias_para_agotarse,
      stock: item.stock_actual,
      comprar: item.cantidad_sugerida,
    }))

  function mostrar(barra, indice) {
    const ancho = lienzo.current?.offsetWidth ?? 0
    const fin = barra.x + barra.width
    setActivo({
      indice,
      x: fin,
      y: barra.y + barra.height / 2,
      alIzquierda: fin + 230 > ancho,
    })
  }

  const fila = activo ? datos[activo.indice] : null

  if (datos.length === 0) {
    return <p className="vacio">Ningún producto tiene ventas recientes para graficar.</p>
  }

  return (
    <figure className="grafico grafico--plano">
      <div ref={lienzo} className="grafico__lienzo" role="img" aria-label="Gráfico de barras de los días que faltan para que se agote cada producto">
        <ResponsiveContainer width="100%" height={Math.max(160, datos.length * 40 + 40)}>
          <BarChart data={datos} layout="vertical" margin={{ top: 4, right: 24, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e1e1dc" />
            <XAxis
              type="number"
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ fill: '#6b7178', fontSize: 12 }}
              tickFormatter={(valor) => `${valor} d`}
            />
            <YAxis
              type="category"
              dataKey="nombre"
              width={170}
              tickLine={false}
              axisLine={false}
              tick={{ fill: '#1f2328', fontSize: 13 }}
            />
            <Bar
              dataKey="dias"
              radius={[0, 6, 6, 0]}
              maxBarSize={22}
              minPointSize={3}
              isAnimationActive={false}
              activeBar={false}
              onMouseEnter={mostrar}
              onMouseLeave={() => setActivo(null)}
            >
              {datos.map((item, indice) => (
                <Cell
                  key={`${item.nombre}-${indice}`}
                  fill={colorDias(item.dias)}
                  fillOpacity={activo && activo.indice !== indice ? 0.35 : 1}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        {fila && (
          <div
            className={`grafico__tooltip grafico__tooltip--fijo${activo.alIzquierda ? ' grafico__tooltip--izquierda' : ''}`}
            style={{ left: activo.x, top: activo.y }}
          >
            <strong>{fila.nombre}</strong>
            <span>Se agota en {fila.dias === 1 ? '1 día' : `${fila.dias} días`}</span>
            <small>
              Stock {formatearCantidad(fila.stock)} · comprar {formatearCantidad(fila.comprar)}
            </small>
          </div>
        )}
      </div>
      <figcaption className="grafico__leyenda">
        <span><i style={{ background: '#b42318' }} /> 7 días o menos</span>
        <span><i style={{ background: '#c47f0a' }} /> 8 a 14 días</span>
        <span><i style={{ background: '#1f7a3a' }} /> 15 días o más</span>
      </figcaption>
    </figure>
  )
}
