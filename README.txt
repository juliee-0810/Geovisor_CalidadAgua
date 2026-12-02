GEOVISOR TEMÁTICO MODULAR — DOS CAPAS

1. Descomprime la carpeta completa.
2. En Visual Studio Code: Archivo > Abrir carpeta > geovisor_dos_capas_modular.
3. Instala Live Server (Ritwick Dey) desde Extensiones.
4. Clic derecho en index.html > Open with Live Server. Se abre una dirección HTTP local.
   Alternativa: desde la terminal de la carpeta, si tienes Python instalado, ejecuta:
   py -m http.server 8000
   y abre http://localhost:8000/.
5. Guarda los cambios para verlos en el navegador. No abras el HTML con doble clic.

ARCHIVOS PRINCIPALES
index.html: estructura, títulos, etiquetas y controles.
estilos.css: diseño visual, colores, tipografías y tamaños.
funcionalidad.js: mapas base, clasificación, leyendas, filtros y consultas.
datos/puntos.geojson: datos originales convertidos a WGS84, 31 registros.
datos/puntos_p2.geojson: 12 puntos P2, geometría reproyectada a EPSG:4326; atributos intactos.
P1: círculos y filtro por temporada. P2: rombos, selector de prioridad/riesgo/zona y filtro de zona. Ambos controles son independientes.
En lugares próximos, amplía el mapa o desactiva temporalmente una capa.
leaflet/: biblioteca y licencia, no modificar.

PUBLICACIÓN
Sube el contenido de geovisor_dos_capas_modular a la raíz del repositorio público de GitHub.
Settings > Pages > Deploy from a branch > main > / (root) > Save.
Los archivos y atributos quedarán públicos; confirma autorización antes de publicar.
No necesita GeoServer. Los mapas base externos sí necesitan Internet y disponibilidad del proveedor.
Los colores son descriptivos, no representan categorías normativas de riesgo.

Las categorías de prioridad y riesgo P2 son las de la fuente, no una validación sanitaria.
