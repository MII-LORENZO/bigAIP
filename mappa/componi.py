#!/usr/bin/env python3
"""Compone i file che la pagina legge, a partire da quelli semplificati da mapshaper.

Scrive  mappa-alta.json   confini dettagliati, usati quando si ingrandisce
        mappa-bassa.json  confini leggeri per la vista del mondo, con i punti dei nomi
        nomi.json         nomi italiani dei Paesi secondo Natural Earth (li legge dati/genera.mjs)
"""
import json

# Voci in cui la sigla usata da Natural Earth non coincide con quella ISO
SIGLE_DIVERSE = ('KOS', 'PSX', 'SAH', 'SDS', 'ALD')


def scrivi(nome, dati, **stile):
    with open(nome, 'w', encoding='utf-8') as f:
        json.dump(dati, f, ensure_ascii=False, **stile)
    print(nome)


for livello in ('alta', 'bassa'):
    mappa = json.load(open(f'lavoro/{livello}.json'))
    geometrie = [
        {'arcs': g['arcs'], 'type': g['type'], 'id': g['properties']['id']}
        for g in mappa['objects']['base']['geometries']
    ]
    mappa['objects'] = {'p': {'type': 'GeometryCollection', 'geometries': geometrie}}
    if livello == 'bassa':
        mappa['punti'] = json.load(open('lavoro/punti.json'))
    scrivi(f'mappa-{livello}.json', mappa, separators=(',', ':'))

nomi = {}
for f in json.load(open('lavoro/ne_10m_admin_0_countries_ita.geojson'))['features']:
    p = f['properties']
    if p['ISO_A2_EH'] != '-99' and (p['ADM0_A3_IT'] == p['ISO_A3_EH'] or p['ADM0_A3_IT'] in SIGLE_DIVERSE):
        nomi.setdefault(p['ISO_A2_EH'], p['NAME_IT'])
scrivi('nomi.json', dict(sorted(nomi.items())), indent=1)
