import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Sector,
  XAxis,
  YAxis,
} from 'recharts'
import { formatearSoles } from '../utils/formato'
import { colorMetodo } from '../utils/reporte'

const RADIAN = Math.PI / 180

function DetallePago({ fila, total, posicion }) {
  const porcentaje = total ? ((fila.monto / total) * 100).toFixed(1) : '0.0'
  return (
    <div className={`grafico__tooltip grafico__tooltip--fijo grafico__tooltip--${posicion.lado}`} style={{ left: posicion.x, top: posicion.y }}>
      <strong>{fila.metodo}</strong>
      <span>{formatearSoles(fila.monto)}</span>
      <small>
        {porcentaje} % · {fila.ventas} {fila.ventas === 1 ? 'venta' : 'ventas'}
      </small>
    </div>
  )
}

export default function GraficosPago({ metodos }) {
  const datos = metodos.map((fila) => ({
    metodo: fila.metodo,
    monto: Number(fila.total),
    ventas: fila.cantidad_ventas,
  }))
  const total = datos.reduce((suma, fila) => suma + fila.monto, 0)
  const [activo, setActivo] = useState(null)
  const fila = activo ? datos[activo.indice] : null

  function mostrarBarra(barra, indice) {
    if (barra.y < 80) {
      setActivo({ indice, origen: 'barras', x: barra.x + barra.width, y: barra.y + 40, lado: 'derecha' })
    } else {
      setActivo({ indice, origen: 'barras', x: barra.x + barra.width / 2, y: barra.y, lado: 'arriba' })
    }
  }

  function mostrarSector(sector, indice) {
    const angulo = -sector.midAngle * RADIAN
    const radio = sector.outerRadius + 8
    const x = sector.cx + radio * Math.cos(angulo)
    const y = sector.cy + radio * Math.sin(angulo)
    setActivo({ indice, origen: 'dona', x, y, lado: x >= sector.cx ? 'derecha' : 'izquierda' })
  }

  function ocultar() {
    setActivo(null)
  }

  function opacidad(indice) {
    return activo && activo.indice !== indice ? 0.35 : 1
  }

  return (
    <div className="graficos-pago">
      <figure className="grafico">
        <figcaption className="grafico__titulo">Monto por tipo de pago</figcaption>
        <div className="grafico__lienzo" role="img" aria-label="Gráfico de barras del monto vendido por tipo de pago">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={datos} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e1e1dc" />
              <XAxis dataKey="metodo" tickLine={false} axisLine={false} tick={{ fill: '#6b7178', fontSize: 13 }} />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={70}
                tick={{ fill: '#6b7178', fontSize: 12 }}
                tickFormatter={(valor) => `S/ ${valor}`}
              />
              <Bar
                dataKey="monto"
                radius={[6, 6, 0, 0]}
                maxBarSize={64}
                isAnimationActive={false}
                activeBar={false}
                onMouseEnter={mostrarBarra}
                onMouseLeave={ocultar}
              >
                {datos.map((item, indice) => (
                  <Cell key={item.metodo} fill={colorMetodo(item.metodo)} fillOpacity={opacidad(indice)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          {fila && activo.origen === 'barras' && <DetallePago fila={fila} total={total} posicion={activo} />}
        </div>
      </figure>

      <figure className="grafico">
        <figcaption className="grafico__titulo">Participación en el total</figcaption>
        <div className="grafico__lienzo" role="img" aria-label="Gráfico de dona con el porcentaje de cada tipo de pago">
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={datos}
                dataKey="monto"
                nameKey="metodo"
                innerRadius="58%"
                outerRadius="88%"
                isAnimationActive={false}
                stroke="#f8f8f5"
                strokeWidth={datos.length > 1 ? 2 : 0}
                activeShape={(props) => <Sector {...props} />}
                onMouseEnter={mostrarSector}
                onMouseLeave={ocultar}
              >
                {datos.map((item, indice) => (
                  <Cell key={item.metodo} fill={colorMetodo(item.metodo)} fillOpacity={opacidad(indice)} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="grafico__centro">
            <small>Total</small>
            <strong>{formatearSoles(total)}</strong>
          </div>
          {fila && activo.origen === 'dona' && <DetallePago fila={fila} total={total} posicion={activo} />}
        </div>
      </figure>
    </div>
  )
}
