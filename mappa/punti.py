#!/usr/bin/env python3
"""Calcola per ogni Paese dove scrivere il nome e che cosa inquadrare quando lo si sceglie.

Legge   lavoro/base.geojson  e  lavoro/ne_10m_admin_0_countries_ita.geojson
Scrive  lavoro/punti.json:  codice → [lon, lat, larghezza, altezza, ovest, sud, est, nord]
        I primi due numeri sono il punto del nome, gli altri due le misure dell'isola o della terra
        principale (sotto una certa grandezza sullo schermo diventa un cerchietto), gli ultimi
        quattro il riquadro da mostrare. Tutto in gradi.
"""
import json
import math

from shapely.geometry import Point, shape
from shapely.ops import polylabel

CODICE = {'KOS': 'XK', 'PSX': 'PS', 'SAH': 'EH'}
SENZA_NOME = ('CLP', 'BRI', 'ESB', 'WSB', 'USG', 'PGA', 'UMI', 'IOA', 'ATC', 'CSI')

# Il punto suggerito da Natural Earth qui non va bene: si usa quello scritto o si calcola
A_MANO = {'US': (-98.5, 39.5), 'NO': (9.5, 61.3)}
CALCOLA = ('FR', 'NL')

# Arcipelaghi: è giusto che il nome cada in mare, tra un'isola e l'altra
ARCIPELAGHI = ('KI', 'FM', 'MH', 'TV', 'PF', 'SC', 'MV', 'TO', 'CK', 'VU', 'SB', 'FJ', 'ID', 'PH', 'JP', 'NZ', 'BS', 'CV')

# Kiribati attraversa la linea del cambio di data: si inquadra Tarawa, dove c'è l'aeroporto principale.
# L'atollo sparisce nella semplificazione, quindi le misure quasi nulle tengono sempre acceso il cerchietto.
FISSI = {'KI': [172.98, 1.45, .01, .01, 169, -4, 178, 4]}

base = json.load(open('lavoro/base.geojson'))
stati = json.load(open('lavoro/ne_10m_admin_0_countries_ita.geojson'))

suggeriti = {}
for f in stati['features']:
    p = f['properties']
    if p['ADM0_A3_IT'] not in SENZA_NOME:
        suggeriti.setdefault(CODICE.get(p['ADM0_A3_IT']) or p['ISO_A2_EH'], (p['LABEL_X'], p['LABEL_Y']))

punti = {}
for f in base['features']:
    codice = f['properties']['id']
    if codice == '-':
        continue
    forma = shape(f['geometry'])
    parti = list(forma.geoms) if hasattr(forma, 'geoms') else [forma]
    # la terra principale, contando che verso i poli la mappa ingrandisce
    grande = max(parti, key=lambda p: p.area * max(.15, math.cos(math.radians(p.centroid.y))))

    if codice in A_MANO:
        x, y = A_MANO[codice]
    elif codice in suggeriti and codice not in CALCOLA:
        x, y = suggeriti[codice]
    else:
        centro = polylabel(grande, 0.05)
        x, y = centro.x, centro.y
    if min(p.distance(Point(x, y)) for p in parti) > 0.3 and codice not in ARCIPELAGHI:
        centro = grande.representative_point()
        x, y = centro.x, centro.y

    # nel riquadro entrano solo le parti grandi e vicine, non i territori lontani
    vicine = [
        p for p in parti
        if p.area >= .06 * grande.area and abs(p.centroid.x - x) < 32 and abs(p.centroid.y - y) < 26
    ] or [grande]
    x0, y0, x1, y1 = grande.bounds
    ovest, sud, est, nord = zip(*(p.bounds for p in vicine))
    valori = (x, y, x1 - x0, y1 - y0, min(ovest), min(sud), max(est), max(nord))
    punti[codice] = [int(v) if v == int(v) else v for v in (round(v, 3) for v in valori)]

punti.update(FISSI)
json.dump(punti, open('lavoro/punti.json', 'w'), separators=(',', ':'))
print(f'{len(punti)} nomi posizionati')
