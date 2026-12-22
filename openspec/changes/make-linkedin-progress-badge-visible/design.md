# Design

El control de cada canal se envolverá en un `span` `relative overflow-visible`. El botón conservará su icono y color; el badge será un elemento hermano con `z-index`, fondo de superficie, borde ámbar y conteo `sent/total`, evitando el clipping del botón y de AG Grid.
