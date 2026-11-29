# Trànsit · Ona Codinenca

Servei d'informació del trànsit de Sant Feliu de Codines i rodalia — Ona Codinenca.

Prototip v0.1 en català. Aplicació estàtica, sense claus API.

## Publicació

A Settings → Pages → Build and deployment, selecciona Deploy from a branch, main, / (root). Desa. Quan finalitzi el desplegament, comprova https://onacodinenca.github.io/transit/.

## Integració

```html
<iframe src="https://onacodinenca.github.io/transit/" width="100%" height="850" style="border:0" loading="lazy" title="Trànsit a Sant Feliu de Codines"></iframe>
```

## Fonts

- [SCT: dades WMS](https://transit.gencat.cat/ca/el_servei/dades-estadistiques/dades-estat-transit/). Capes SERVEI, AFECTACIONS_DE_CIRCULACIO, AFECTACIONS_PER_OBRES i CONS; CRS EPSG:4326.
- [ICGC: mapa base](https://www.icgc.cat/ca/Geoinformacio-i-mapes/Servei-de-Mapa-Base), capa topografic.
- Leaflet 1.9.4.

## Validació abans de publicar a la ràdio

- [ ] Verificar càrrega del mapa base i de cada capa SCT al navegador.
- [ ] Comparar cobertura C-59, BP-1432 i C-1413b amb el visor oficial.
- [ ] Comprovar que els errors de xarxa són visibles i no equivalen a circulació fluida.
- [ ] Provar el mòbil i l'iframe.
- [ ] Validar color corporatiu i condicions de reutilització.

La recepció d'imatges WMS no certifica l'antiguitat ni la cobertura de les dades. No hi ha dades simulades.
