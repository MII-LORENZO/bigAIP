#!/usr/bin/env python3
"""Prepara i confini della mappa partendo da Natural Earth, scala 1:10 milioni, versione italiana.

Legge   lavoro/ne_10m_admin_0_countries_ita.geojson  e  lavoro/ne_10m_land.geojson
Scrive  lavoro/base.geojson: un elemento per ogni Paese o territorio, con il codice ISO di due
        lettere, più un elemento «-» che raccoglie tutto ciò che sulla mappa resta grigio.
"""
import json

from shapely import MultiPolygon, make_valid
from shapely.geometry import box, mapping, shape
from shapely.ops import unary_union

# Voci che Natural Earth tiene separate e che qui prendono il codice di chi ne pubblica l'AIP.
# Attenzione al campo NAME_IT: per PGA dice «isola di Wake», ma sono le isole Spratly.
CODICE = {
    'KOS': 'XK',  # Kosovo
    'PSX': 'PS',  # Palestina
    'SAH': 'EH',  # Sahara Occidentale
    'CLP': 'FR',  # Clipperton
    'BRI': 'BR',  # Isola Brasiliana
    'ESB': 'CY',  # base britannica di Dhekelia, a Cipro
    'WSB': 'CY',  # base britannica di Akrotiri, a Cipro
    'USG': 'CU',  # base navale di Guantanamo
    'UMI': 'US',  # isole minori degli Stati Uniti: Wake, Midway e altre
    'IOA': 'AU',  # isole Christmas e Cocos
    'ATC': 'AU',  # isole Ashmore e Cartier
    'CSI': 'AU',  # isole del Mar dei Coralli
}

# In grigio: aree contese non assegnate a nessuno e territori senza aeroporti civili
GRIGIO = {
    'PGA',  # isole Spratly
    'SCR',  # Scarborough
    'BRT',  # Bir Tawil
    'IOT',  # Territorio britannico dell'oceano Indiano
    'ATF',  # Terre australi e antartiche francesi
    'SGS',  # Georgia del Sud e Sandwich Australi
    'HMD',  # isole Heard e McDonald
    'PCN',  # Pitcairn
}

ESCLUSI = {'ATA'}  # l'Antartide non si disegna


def poligoni(forma):
    """Scompone una forma, anche non valida, nei suoi singoli poligoni."""
    forma = make_valid(forma)
    if forma.geom_type == 'Polygon':
        return [forma]
    if hasattr(forma, 'geoms'):
        return [p for parte in forma.geoms for p in poligoni(parte)]
    return []


def oltremare(codice, x, y):
    """Natural Earth unisce alla madrepatria i territori d'oltremare: qui tornano separati."""
    if codice == 'FR':
        if x < -51 and y < 7:
            return 'GF'  # Guyana francese
        if -62.5 < x < -60.9 and 15.7 < y < 16.7:
            return 'GP'  # Guadalupa
        if -61.4 < x < -60.7 and 14.2 < y < 15.1:
            return 'MQ'  # Martinica
        if 54 < x < 57 and -22 < y < -20:
            return 'RE'  # Riunione
        if 44.5 < x < 45.6 and -13.3 < y < -12.4:
            return 'YT'  # Mayotte
    if codice == 'NL' and x < -50:
        return 'BQ'  # Bonaire, Saba e Sint Eustatius
    return codice


def elemento(codice, forma):
    return {'type': 'Feature', 'properties': {'id': codice}, 'geometry': mapping(forma)}


stati = json.load(open('lavoro/ne_10m_admin_0_countries_ita.geojson'))
terre = json.load(open('lavoro/ne_10m_land.geojson'))

paesi, grigi = {}, []
for f in stati['features']:
    sigla = f['properties']['ADM0_A3_IT']
    if sigla in ESCLUSI:
        continue
    parti = poligoni(shape(f['geometry']))
    if sigla in GRIGIO:
        grigi += parti
        continue
    codice = CODICE.get(sigla) or f['properties']['ISO_A2_EH']
    if not codice or codice == '-99':
        raise SystemExit(f'{sigla}: manca il codice, aggiungilo a CODICE o a GRIGIO')
    for p in parti:
        x, y = p.representative_point().coords[0]
        paesi.setdefault(oltremare(codice, x, y), []).append(p)

# Le terre emerse che nessuno Stato copre nella versione italiana diventano grigie
coperto = unary_union([p for parti in paesi.values() for p in parti] + grigi)
emerse = unary_union([make_valid(shape(f['geometry'])) for f in terre['features']])
scoperto = emerse.intersection(box(-180, -60, 180, 90)).difference(coperto.buffer(0.015))
buchi = [p.buffer(0.03) for p in poligoni(scoperto) if p.area > 0.012]
grigi += [p for b in buchi for p in poligoni(b.difference(coperto))]

elementi = [
    elemento(codice, unary_union(parti) if len(parti) == 1 else MultiPolygon(parti))
    for codice, parti in sorted(paesi.items())
]
elementi.append(elemento('-', MultiPolygon(grigi)))
json.dump({'type': 'FeatureCollection', 'features': elementi}, open('lavoro/base.geojson', 'w'))
print(f'{len(paesi)} Paesi e territori, {len(buchi)} aree scoperte messe in grigio')
