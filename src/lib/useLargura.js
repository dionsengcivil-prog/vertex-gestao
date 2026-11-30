import { useEffect, useRef, useState } from 'react'

// A largura que o elemento tem na tela agora, atualizada quando a janela muda. Os gráficos usam
// para desenhar no tamanho real: assim a letra tem sempre o mesmo tamanho, em tela larga ou estreita.
export function useLargura(padrao) {
  const ref = useRef(null)
  const [largura, setLargura] = useState(padrao)
  useEffect(() => {
    const elemento = ref.current
    if (!elemento) return undefined
    const observador = new ResizeObserver(([entrada]) => setLargura(Math.round(entrada.contentRect.width)))
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [])
  return [ref, largura]
}
