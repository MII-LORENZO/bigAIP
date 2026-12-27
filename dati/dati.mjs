// Dati di bigAIP: una riga per ogni Paese, o per ogni gruppo di Paesi che condivide lo stesso AIP.
//
//   v('IT SM', 'Ente', [L('Testo del link', 'https://…')], ok, { come: '…', nota: '…' });
//
// La prima lettera è il colore: v verde, b blu, a arancione, r rosso.
// ok, el e no dicono come è stato controllato il link: sito aperto, preso da un elenco, muto.
// Il significato di ogni campo e i criteri dei colori sono in docs/dati.md.
const OGGI = '27 dicembre 2026';
export const paesi = {};
const ok = 'aperto', el = 'elenco', no = 'muto';
const L = (t, u) => ({ testo: t, url: u });
function add(colore, ids, ente, links, controllo, extra = {}) {
  for (const id of ids.split(' ')) {
    if (paesi[id]) throw new Error('doppione ' + id);
    paesi[id] = { colore, ente, link: links, controllo, ...extra };
  }
}
const v = (...a) => add('verde', ...a), b = (...a) => add('blu', ...a), a = (...x) => add('arancione', ...x), r = (...x) => add('rosso', ...x);

const EAD = L('EAD Basic (EUROCONTROL)', 'https://www.ead.eurocontrol.int/cms-eadbasic/opencms/en/login/ead-basic/');
const SIA = 'https://www.sia.aviation-civile.gouv.fr/';
const FAA = L('AIP degli Stati Uniti (FAA)', 'https://www.faa.gov/air_traffic/publications/atpubs/aip_html/');
const CSP = L('Chart Supplement Pacific (FAA)', 'https://www.faa.gov/air_traffic/flight_info/aeronav/digital_products/dafd/');

/* ---------------- Europa ---------------- */
v('AL', 'Albcontrol', [L('AIP Albania', 'https://www.albcontrol.al/aip/')], el);
v('AD', 'ENAIRE e SIA', [L('AIP Spagna', 'https://aip.enaire.es/aip/'), L('AIP Francia', SIA)], el, { nota: 'Andorra non ha un aeroporto né un AIP proprio. Lo scalo più vicino, La Seu d’Urgell, è nell’AIP della Spagna.' });
b('AM', 'ARMATS', [EAD, L('Pagina eAIP di ARMATS', 'http://www.armats.am/activities/ais/eaip')], el, { come: 'Iscriviti gratis a EAD Basic, entra nella libreria AIP e scegli Armenia. In alternativa prova la pagina eAIP di ARMATS.' });
b('AZ', 'AZANS', [EAD], el, { come: 'Il servizio nazionale non ha un sito con l’AIP. Iscriviti gratis a EAD Basic, entra nella libreria AIP e scegli Azerbaigian.' });
v('AT', 'Austro Control', [L('eAIP Austria', 'https://eaip.austrocontrol.at/')], el);
v('BY', 'Belaeronavigatsia', [L('eAIP Bielorussia', 'https://www.ban.by/ru/sbornik-aip/amdt')], ok, { nota: 'La consultazione online è libera. Serve un account solo per scaricare tutto in un file zip.' });
v('BE LU', 'skeyes', [L('eAIP Belgio e Lussemburgo', 'https://ops.skeyes.be/')], el, { nota: 'Belgio e Lussemburgo hanno un AIP unico.' });
v('BA', 'BHANSA', [L('eAIP Bosnia ed Erzegovina', 'https://eaip.bhansa.gov.ba/')], el);
v('BG', 'BULATSA', [L('AIP Bulgaria', 'https://b-flip.bulatsa.com/publications/aip/home'), L('Pagina AIS di BULATSA', 'https://www.bulatsa.com/en/services/aeronautical-information-services/')], el);
v('HR', 'Croatia Control', [L('AIP Croazia', 'https://www.crocontrol.hr/en/services/aeronautical-information-management/')], el);
v('CY', 'Department of Civil Aviation', [L('AIP Cipro', 'http://www.mcw.gov.cy/mcw/DCA/AIS/ais.nsf/index_en/index_en')], el);
v('CZ', 'ANS CR', [L('AIP Repubblica Ceca', 'https://aim.rlp.cz/')], el);
v('DK', 'Naviair', [L('AIP Danimarca', 'https://aim.naviair.dk/')], el);
v('FO GL', 'Naviair', [L('AIP Danimarca, Fær Øer e Groenlandia', 'https://aim.naviair.dk/')], el, { nota: 'È pubblicato da Naviair, il servizio danese.' });
v('EE', 'EANS', [L('AIP Estonia', 'https://aim.eans.ee/')], el);
v('FI', 'Fintraffic ANS', [L('AIP Finlandia', 'https://www.ais.fi/')], el);
v('AX', 'Fintraffic ANS', [L('AIP Finlandia', 'https://www.ais.fi/')], el, { nota: 'Le Åland sono nell’AIP della Finlandia.' });
v('FR', 'SIA (DGAC)', [L('AIP Francia', SIA)], el, { nota: 'Lo stesso sito pubblica anche gli AIP dei territori francesi d’oltremare.' });
v('MC', 'SIA (DGAC)', [L('AIP Francia', SIA)], el, { nota: 'Monaco ha solo un eliporto e non ha un AIP proprio: usa quello della Francia.' });
v('GE', 'Sakaeronavigatsia', [L('AIP Georgia', 'https://ais.airnav.ge/en/')], el);
v('DE', 'DFS', [L('AIP Germania (BasicAIP)', 'https://aip.dfs.de/basicAIP/')], el);
v('GI', 'Governo di Gibilterra', [L('AIP Gibilterra', 'https://www.gibraltar.gov.gi/civil-aviation/gibraltar-aeronautical-information-publication')], el);
v('GR', 'HASP', [L('AIP Grecia', 'https://aisgr.hasp.gov.gr/')], ok, { nota: 'Prima di entrare il sito chiede solo di spuntare «Non sono un robot». Non serve un account.' });
v('HU', 'HungaroControl', [L('eAIP Ungheria', 'https://ais-en.hungarocontrol.hu/aip/')], el);
v('IS', 'Isavia ANS', [L('AIP Islanda', 'https://www.avians.is/en/c-preflight-information')], el);
v('IE', 'AirNav Ireland', [L('AIP Irlanda', 'https://www.airnav.ie/air-traffic-management/aeronautical-information-management')], el);
const IT = [L('AIP Italia, dal sito ENAV', 'https://www.enav.it/'), L('Crea l’account ENAV', 'https://www.enav.it/en/node/118'), EAD];
b('IT', 'ENAV', IT, el, { come: 'Crea un account gratuito su enav.it, accedi e vai in Servizi, poi AIP. In alternativa c’è EAD Basic, anche questo gratis con registrazione.' });
b('SM', 'ENAV', IT, el, { come: 'San Marino non ha un AIP proprio: usa quello dell’Italia. Crea un account gratuito su enav.it e vai in Servizi, poi AIP.' });
b('VA', 'ENAV', IT, el, { come: 'Il Vaticano ha solo un eliporto e nessun AIP: vale quello dell’Italia. Crea un account gratuito su enav.it e vai in Servizi, poi AIP.' });
v('XK', 'ASHNA', [L('Pagina AIS del Kosovo', 'https://www.ashna-ks.org/en/services/ais/')], el);
v('LV', 'LGS', [L('AIP Lettonia', 'https://ais.lgs.lv/')], el);
const CH = [EAD, L('skybriefing (skyguide)', 'https://www.skybriefing.com/')];
b('CH', 'skyguide', CH, ok, { come: 'Passa da EAD Basic: iscriviti gratis, entra nella libreria AIP e scegli Svizzera. Sul sito svizzero skybriefing lo stesso AIP costa circa 98 € l’anno.' });
b('LI', 'skyguide', CH, ok, { come: 'Il Liechtenstein è coperto dall’AIP della Svizzera. Gratis si trova su EAD Basic: iscriviti, entra nella libreria AIP e scegli Svizzera. Su skybriefing invece è a pagamento.' });
v('LT', 'Oro Navigacija', [L('AIP Lituania', 'https://www.ans.lt/en/aim')], el);
v('MT', 'Transport Malta', [L('AIP Malta', 'https://www.transport.gov.mt/aviation/air-navigation-services-aerodromes/aeronautical-information-publication-3764')], el);
v('MD', 'MOLDATSA', [L('AIP Moldavia', 'https://aim.moldatsa.md/')], el);
v('ME RS', 'SMATSA', [L('eAIP Serbia e Montenegro', 'https://smatsa.rs/upload/aip/published/start_page.html')], el, { nota: 'Serbia e Montenegro hanno un AIP unico.' });
v('NL', 'LVNL', [L('AIP Paesi Bassi', 'https://www.lvnl.nl/diensten/aip')], el);
v('MK', 'M-NAV', [L('eAIP Macedonia del Nord', 'http://ais.m-nav.info/eAIP/current/en/index.htm')], el);
v('NO', 'Avinor', [L('AIP Norvegia (IPPC)', 'https://www.ippc.no/ippc/index.jsp')], el);
v('PL', 'PANSA', [L('AIP Polonia', 'https://www.ais.pansa.pl/en/publications/ais-products/')], el);
v('PT', 'NAV Portugal', [L('AIP Portogallo', 'https://ais.nav.pt/')], el, { nota: 'Comprende Azzorre e Madeira.' });
v('RO', 'ROMATSA', [L('AIP Romania', 'https://www.aisro.ro/')], el);
a('RU', 'CAICA', [L('Pubblicazioni ufficiali (caica.ru)', 'http://www.caica.ru/ANI_Official/?lang=en'), L('Elenco prodotti (caica.ru)', 'https://www.caica.ru/products/?lang=en')], no, {
  come: 'L’AIP si legge in chiaro su caica.ru, il sito del centro di informazione aeronautica di Mosca, e riguarda soprattutto gli aeroporti internazionali. Il sito rifiuta i controlli automatici, quindi va provato a mano: se dall’Italia non si apre, scrivi a office@caica.ru.',
  nota: 'L’EASA sconsiglia di volare sulla Russia a ovest di 60° E. L’avviso vale almeno fino al 31 gennaio 2027.' });
v('SK', 'LPS SR', [L('AIP Slovacchia', 'https://aim.lps.sk/web/')], el);
v('SI', 'Slovenia Control', [L('AIP Slovenia', 'https://aim.sloveniacontrol.si/aim/products/')], el);
v('ES', 'ENAIRE', [L('AIP Spagna', 'https://aip.enaire.es/aip/')], el, { nota: 'Comprende Baleari e Canarie.' });
v('SE', 'LFV', [L('AIP Svezia', 'https://aro.lfv.se/Editorial/View/IAIP')], el);
v('TR', 'DHMI', [L('AIP Turchia', 'https://www.dhmi.gov.tr/Sayfalar/aipturkey.aspx')], ok);
a('UA', 'UkSATSE', [EAD, L('AIS dell’Ucraina', 'https://www.aisukraine.net/titul_en.php')], ok, {
  come: 'Il sito ucraino dà l’AIP solo agli abbonati: in chiaro c’è soltanto la parte GEN 4.2 sulle tariffe. EUROCONTROL però lo indica nella libreria AIP di EAD Basic, gratuita con registrazione: prova prima lì.',
  nota: 'Lo spazio aereo è chiuso ai voli civili dal 24 febbraio 2022, quindi molte parti sono ferme. Gli ultimi supplementi AIP sul sito sono di dicembre 2022.' });
v('GB', 'NATS', [L('AIP Regno Unito', 'https://nats-uk.ead-it.com/cms-nats/opencms/en/Publications/AIP/'), L('AIS del Regno Unito (NATS)', 'https://www.nats.aero/do-it-online/ais/')], ok, { nota: 'In cima alla pagina c’è un modulo di accesso, ma per l’AIP non serve: scorri fino a «AIRAC» e scegli «Online Version» o il PDF. L’account, gratuito, serve per i bollettini con i NOTAM.' });
v('GG IM JE', 'NATS', [L('AIP Regno Unito', 'https://nats-uk.ead-it.com/cms-nats/opencms/en/Publications/AIP/'), L('AIS del Regno Unito (NATS)', 'https://www.nats.aero/do-it-online/ais/')], ok, { nota: 'È nell’AIP del Regno Unito. In cima alla pagina c’è un modulo di accesso, ma per l’AIP non serve: scorri fino a «AIRAC» e scegli «Online Version» o il PDF. L’account, gratuito, serve per i bollettini con i NOTAM.' });

/* ---------------- Medio Oriente ---------------- */
v('BH', 'Bahrain CAA', [L('eAIP Bahrein', 'https://aim.mtt.gov.bh/')], el);
a('IR', 'Iran Airports Company', [L('AIP Iran', 'https://ais.airport.ir/')], no, {
  come: 'L’AIP sarebbe pubblico sul portale AIS di Iran Airports, ma al controllo il sito non rispondeva dall’estero. Riprova in giorni e orari diversi.',
  nota: 'Nel 2026 il Paese è stato colpito da una guerra, ora in tregua: la FIR Teheran ha riaperto ai sorvoli a ottobre e l’EASA mantiene un avviso di zona di conflitto.' });
a('IQ', 'GCANS', [L('AIS Iraq', 'https://gcaan.gov.iq/'), L('Aviazione civile irachena', 'https://www.icaa.gov.iq/')], no, { come: 'Le pubblicazioni sono sul sito del servizio di navigazione aerea, che però respinge molte connessioni: al controllo dava errore 403. Prova dal tuo browser; se è bloccato, chiedi il PDF all’aviazione civile irachena.', nota: 'A novembre 2026 l’EASA raccomanda di non volare nello spazio aereo iracheno, a nessuna quota.' });
v('IL', 'Israel Airports Authority', [L('eAIP Israele', 'https://e-aip.azurefd.net/'), L('Pagina ufficiale', 'https://www.gov.il/en/Departments/General/electronic-aip')], el);
v('JO', 'CARC', [L('AIP Giordania', 'https://carc.gov.jo/en/directory-flight-information')], el);
v('KW', 'DGCA', [L('AIP Kuwait', 'https://dgca.gov.kw/AIP')], el);
a('LB', 'DGCA', [L('Pagina AIP (aeroporto di Beirut)', 'https://beirutairport.gov.lb/zip/'), L('olba.aero', 'https://www.olba.aero/AIP.php')], ok, { come: 'La pagina ufficiale chiede una password e non offre l’iscrizione: va richiesta all’aviazione civile di Beirut. Alcuni elenchi indicano anche olba.aero, che prima di aprirsi fa una verifica del browser.' });
v('OM', 'Oman CAA', [L('eAIP Oman', 'https://aim.caa.gov.om/')], el);
r('PS', 'Nessun servizio AIS', [], ok, { causa: 'guerra', motivo: 'Non esiste un AIP palestinese. L’aeroporto di Gaza è stato distrutto nei primi anni 2000 e quello di Gerusalemme-Qalandia è chiuso; lo spazio aereo è controllato da Israele.', come: 'Per lo spazio aereo guarda l’AIP di Israele, che copre la FIR Tel Aviv. Sugli scali palestinesi non ci sono dati pubblicati.' });
b('QA', 'Qatar CAA', [L('AIM Qatar', 'https://www.caa.gov.qa/en/aeronautical-information-management')], ok, { come: 'Sulla pagina ufficiale premi «View eAIP». Alcuni elenchi segnalano che serve un account gratuito, ma la pagina lo chiede solo per i bollettini pre-volo: prova prima senza.' });
v('SA', 'SANS', [L('eAIP Arabia Saudita', 'https://aimss.sans.com.sa/assets/FileManagerFiles/History-en-SA.html'), L('AIM di SANS', 'https://www.sans.com.sa/services/services-aim')], el);
v('SY', 'GACA', [L('eAIP Siria', 'https://eaip.gaca.gov.sy/')], ok, { nota: 'È tornato online da poco: la prima edizione del nuovo eAIP è del 28 ottobre 2026 e c’è anche il PDF completo.' });
b('AE', 'GCAA', [L('AIP Emirati Arabi Uniti', 'https://www.gcaa.gov.ae/en/ais/aip-view-package'), L('Pagina AIM della GCAA', 'https://www.gcaa.gov.ae/en/ais/Pages/default.aspx')], ok, { come: 'Serve un account gratuito: come crearlo è spiegato nel link «How to Register For UAE AIP» della pagina. Poi accedi e usa View o Download.' });
r('YE', 'CAMA', [L('Aviazione civile dello Yemen', 'http://www.cama.gov.ye/')], no, { causa: 'guerra', motivo: 'Il Paese è in guerra dal 2014 e il controllo del territorio è diviso. Gli elenchi internazionali rimandano solo al sito dell’autorità, che al controllo era irraggiungibile.', come: 'Riprova il sito ogni tanto e cerca la sezione AIS. Altrimenti restano solo le raccolte commerciali, come Jeppesen, a pagamento.' });

/* ---------------- Asia ---------------- */
v('AF', 'ACAA', [L('AIP Afghanistan', 'https://www.afgais.com/')], ok, { nota: 'Aggiornato: l’edizione 103 entra in vigore il 21 gennaio 2027. Sulla stessa pagina c’è il piano di emergenza per lo spazio aereo di Kabul.' });
v('BD', 'CAAB', [L('AIP Bangladesh', 'https://www.caab.gov.bd/aip/')], el);
v('BT', 'Department of Air Transport', [L('eAIP Bhutan', 'https://www.doat.gov.bt/aip/'), L('Paro (VQPR), emendamento AIRAC 01/2025', 'https://www.doat.gov.bt/wp-content/uploads/2025/07/AIRAC-AIP-AMDT-01_2025.pdf')], ok, { nota: 'Paro è VQPR, nella sezione AD 2.1. La scheda di base può essere più vecchia: leggi anche gli emendamenti, elencati sotto nella stessa pagina.' });
v('BN', 'DCA Brunei', [L('eAIP Brunei', 'https://www.dca.gov.bn/eaip/'), L('Supplementi, circolari e NOTAM', 'https://www.dca.gov.bn/aip-page/')], ok, { nota: 'L’eAIP si apre senza account. L’edizione vista al controllo vale dal 20 giugno 2026.' });
v('KH', 'CATS', [L('eAIP Cambogia', 'https://aim.cats.com.kh/eaip.html')], el);
b('CN', 'CAAC', [L('eAIP Cina', 'https://www.eaipchina.cn/')], no, { come: 'Crea un account gratuito su eaipchina.cn e accedi. Dall’estero il sito a volte non risponde: riprova più tardi.', nota: 'La parte pubblica copre soprattutto gli aeroporti aperti ai voli internazionali. Esiste anche un AIP nazionale (NAIP), riservato, che non si può avere.' });
v('HK', 'Hong Kong CAD', [L('eAIP Hong Kong', 'https://www.ais.gov.hk/')], el);
v('MO', 'AACM', [L('AIP Macao', 'https://www.aacm.gov.mo/en/industry-page/DataCompilation/AIP')], el);
v('IN', 'AAI', [L('eAIP India', 'https://aim-india.aai.aero/')], el);
a('ID', 'AirNav Indonesia', [L('AIS Center AirNav', 'https://pia.airnavindonesia.co.id/'), L('iWish, portale AIM del ministero', 'https://iwish.dephub.go.id/')], ok, { come: 'Il portale chiede di accedere prima di mostrare l’AIP e non dice se l’iscrizione è aperta a tutti. Prova «Sign in» e poi iWish; se non va, chiedi un account ad AirNav.' });
b('JP', 'JCAB', [L('SWIM portal', 'https://top.swim.mlit.go.jp/swim/')], el, { come: 'Crea un account gratuito sul portale SWIM, poi apri il servizio di consultazione AIP (AIP閲覧サービス). È quasi tutto in giapponese: aiutati con la traduzione del browser. Il vecchio sito AIS JAPAN è stato chiuso.' });
v('KZ', 'Kazaeronavigatsia', [L('eAIP Kazakistan', 'http://www.ans.kz/en/ais/eaip'), EAD], el);
v('KG', 'Kyrgyzaeronavigatsia', [L('AIS Kirghizistan', 'https://ansp.kg/aeronautical-information-service'), EAD], el);
r('KP', 'GACA', [], el, { causa: 'non online', motivo: 'L’AIP esiste (la quinta edizione è del giugno 2024) ma non è su Internet: EUROCONTROL riporta solo un contatto, senza sito. Arriva a pochi soggetti che lo ricevono direttamente, come l’editore di carte Jeppesen.', come: 'In pratica si trova solo nelle raccolte commerciali, a pagamento. Per lo spazio aereo vicino guarda gli AIP di Corea del Sud, Giappone, Russia e Cina.' });
v('KR', 'KOCA', [L('eAIP Corea del Sud', 'https://aim.koca.go.kr/aim/main.do')], el);
a('LA', 'DCA Laos', [L('Servizi di navigazione aerea del Laos', 'https://www.dcal.gov.la/en/ans')], ok, { come: 'Il sito si apre, ma la sezione sullo spazio aereo è ancora vuota e l’AIP non c’è. Chiedilo scrivendo a info@dcal.gov.la.' });
v('MY', 'CAAM', [L('eAIP Malaysia', 'https://aip.caam.gov.my/aip/eAIP/history-en-MS.html')], el);
v('MV', 'MNATS', [L('AIP Maldive', 'https://mnats.aero/'), L('Pagina AIP di MACL', 'https://www.macl.aero/corporate/services/operational/ans/aip')], el);
v('MN', 'CAA Mongolia', [L('AIP Mongolia', 'http://www.ais.mn/')], el);
v('MM', 'DCA Myanmar', [L('AIP Myanmar', 'http://www.ais.gov.mm/')], el, { nota: 'Il Paese è in guerra civile: controlla la data dell’edizione prima di fidarti dei dati.' });
v('NP', 'CAAN', [L('eAIP Nepal', 'https://e-aip.caanepal.gov.np/')], el);
v('PK', 'Pakistan Airports Authority', [L('eAIP Pakistan', 'https://www.paa.gov.pk/aeronautical-information/electronic-aeronautical-information-publication')], el);
b('PH', 'CAAP', [L('AIP Filippine', 'https://ais.caap.gov.ph/home'), EAD], el, { come: 'Crea un account gratuito sul portale AIS della CAAP. In alternativa EUROCONTROL lo indica anche nella libreria AIP di EAD Basic, gratuita con registrazione.' });
v('SG', 'CAAS', [L('eAIP Singapore', 'https://aim-sg.caas.gov.sg/')], el);
v('LK', 'AASL', [L('eAIP Sri Lanka', 'https://www.aimsrilanka.lk/')], el);
v('TW', 'CAA Taiwan', [L('eAIP Taipei FIR', 'https://ais.caa.gov.tw/eaip/')], el);
const comeCAICA = 'Lo pubblica in chiaro lo stesso centro di Mosca che cura l’AIP russo. Il sito rifiuta i controlli automatici, quindi va provato a mano: se dall’Italia non si apre, scrivi a office@caica.ru.';
a('TJ', 'CAICA', [L('AIP Tagikistan (caica.ru)', 'http://www.caica.ru/aiptjk/')], no, { come: comeCAICA });
a('TM', 'CAICA', [L('AIP Turkmenistan (caica.ru)', 'http://www.caica.ru/aiptkm/?lang=en')], no, { come: comeCAICA });
v('TH', 'CAAT', [L('AIP Thailandia', 'https://ais.caat.or.th/')], el);
v('TL', 'AACTL', [L('AIP Timor Est', 'https://aactl.gov.tl/aip/aip-list/')], el);
v('UZ', 'Uzaeronavigation', [L('AIP Uzbekistan', 'https://uzaeronavigation.com/ais/')], el);
v('VN', 'VATM', [L('eAIP Vietnam', 'https://aim.vatm.vn/images/stories/vnaic.vn/SanPhamDichVu/AIPVietNam/AIP/history-en-GB.html'), L('AIS di VATM', 'https://vatm.vn/aeronautical-information-services-ais-tn195.html')], el);

/* ---------------- Africa ---------------- */
v('BJ BF CM CF TD KM CG CI GQ GA GW MG ML MR NE SN TG', 'ASECNA', [L('eAIP ASECNA', 'https://aim.asecna.aero/html/index-fr-FR.html')], ok, { nota: 'ASECNA pubblica un unico AIP per 17 Stati, aggiornato al 24 dicembre 2026. Le schede degli aeroporti sono nella parte AD 2, divise per Paese.' });
v('RW', 'RCAA', [L('eAIP Ruanda (sul sito ASECNA)', 'https://aim.asecna.aero/html/index-fr-FR.html')], ok, { nota: 'Sul sito ASECNA apri la scheda «AIP RWANDA» in alto.' });
v('DZ', 'ENNA', [L('AIP Algeria', 'https://www.sia-enna.dz/')], el);
a('AO', 'ANAC', [L('Aviazione civile dell’Angola', 'https://anac.ao/en/')], el, { come: 'Gli elenchi internazionali portano solo alla home dell’autorità. Cerca la sezione AIS o AIP; se manca, chiedi il PDF via email.' });
r('BW', 'CAAB', [L('AIM Botswana', 'https://www.caab.co.bw/aeronautical-information-management/')], ok, { causa: 'non online', motivo: 'L’AIP esiste solo su carta, a fogli mobili: lo dice la pagina ufficiale.', come: 'Chiedilo alla sede AIS di Gaborone scrivendo ad aishq@caab.co.bw.' });
a('BI', 'AACB', [L('AIM Burundi', 'https://aacb.gov.bi/fr/sb7/')], ok, { come: 'La pagina AIM si apre, ma l’AIP non c’è: trovi circolari e il modulo per abbonarsi, fermi al 2023. Per l’AIP e le condizioni scrivi ad aacb@aacb.gov.bi.' });
v('CV', 'ASA', [L('eAIP Capo Verde', 'https://eaip.asa.cv/'), L('Supplementi, circolari e NOTAM', 'https://www.asa.cv/web/guest/ais-home')], ok, { nota: 'L’eAIP si apre senza account. L’ultimo emendamento caricato è dell’aprile 2024: per le modifiche successive guarda i supplementi e i NOTAM.' });
a('CD', 'RVA e AAC', [L('Aviazione civile della RD Congo', 'https://www.aacrdc.org/website/')], el, { come: 'Gli elenchi internazionali portano solo alla home dell’autorità. L’AIP va chiesto al servizio di navigazione aerea RVA o all’aviazione civile (AAC).' });
a('DJ', 'Aviazione civile di Gibuti', [L('AIP Gibuti', 'https://djibaviationcivile.com/aip?id=61a3bf992a5e4d2a901c8f40')], no, { come: 'L’AIP sta dietro un accesso con password, senza un’iscrizione chiara, e al controllo il portale non rispondeva. L’account va chiesto all’aviazione civile di Gibuti.' });
a('EG', 'NANSC', [L('Pubblicazioni AIS di NANSC', 'https://www.nansceg.net/ais.html'), L('Aviazione civile egiziana', 'https://www.civilaviation.gov.eg/ecaa/11')], ok, { come: 'Sul sito di NANSC sono liberi solo gli ultimi emendamenti in PDF (l’AIRAC 01/27 vale dal 21 gennaio 2027). Il volume completo non c’è: va chiesto a NANSC.' });
r('ER', 'Aviazione civile eritrea', [], el, { causa: 'non online', motivo: 'Non risulta nessun sito con l’AIP: EUROCONTROL riporta solo un contatto e gli altri elenchi lo danno come non disponibile.', come: 'Si può solo scrivere all’autorità di Asmara oppure usare le raccolte commerciali, come Jeppesen, a pagamento.' });
a('SZ', 'ESWACAA', [L('Aviazione civile di eSwatini', 'https://www.eswacaa.co.sz/')], el, { come: 'Gli elenchi internazionali portano solo alla home dell’autorità. Cerca la sezione AIS o AIP; se manca, chiedi il PDF via email.' });
r('ET', 'ECAA', [L('AIS Etiopia, con i prezzi', 'https://ecaa.gov.et/services/aeronautical-info')], ok, { causa: 'a pagamento', motivo: 'L’AIP si compra: 100 dollari, più 30 dollari l’anno per gli emendamenti.', come: 'Condizioni e modalità di pagamento sono in fondo alla pagina. Per chiarimenti scrivi a caa.airnav@ethionet.et.' });
r('GM', 'GCAA', [L('Aviazione civile del Gambia', 'https://gcaa.aero/'), L('eAIP Gambia', 'https://eaip.gcaa.aero/eaip-gambia/html/historic/history.html')], no, { causa: 'a pagamento', motivo: 'L’AIP è in abbonamento e il portale eAIP al controllo non rispondeva.', come: 'Chiedi condizioni e prezzo all’autorità (GCAA) dal suo sito.' });
a('GH', 'GCAA', [L('AIS Ghana', 'http://www.gcaa.com.gh/notam/')], el, { come: 'Online ci sono i NOTAM e i contatti, non l’AIP. Scrivi al servizio AIS dalla pagina dei contatti chiedendo come averlo.' });
v('GN LR SL', 'Roberts FIR', [L('AIP Roberts FIR', 'https://www.robertsfir.org/aip.html')], el, { nota: 'Guinea, Liberia e Sierra Leone hanno un AIP unico.' });
r('KE', 'KCAA', [L('Prezzi dell’AIP Kenya', 'https://eaip.kcaa.or.ke/Home/Purchase%20text.html'), L('Portale AIM Kenya', 'https://eaip.kcaa.or.ke/')], ok, { causa: 'a pagamento', motivo: 'L’AIP si compra: 255 dollari dall’estero, più 75 dollari l’anno per gli aggiornamenti.', come: 'L’acquisto passa dal portale. Per informazioni scrivi ad ais@kcaa.or.ke.' });
a('LS', 'DCA Lesotho', [L('Aviazione civile del Lesotho', 'http://www.civilair.org.ls/')], el, { come: 'Gli elenchi internazionali portano solo alla home dell’autorità. Cerca la sezione AIS o AIP; se manca, chiedi il PDF via email.' });
r('LY', 'LYCAA', [L('Aviazione civile libica', 'https://caa.gov.ly/ais/')], ok, { causa: 'guerra', motivo: 'Il Paese esce da anni di guerra civile ed è ancora diviso. Il link AIS ufficiale oggi porta alla home dell’autorità, dove dell’AIP non c’è traccia.', come: 'Scrivi all’autorità (LYCAA) dal sito. In alternativa restano le raccolte commerciali, come Jeppesen, a pagamento.' });
a('MW', 'CAA Malawi', [L('Contatti dell’aviazione civile', 'https://www.caa.gov.mw/contact/')], el, { come: 'Gli elenchi internazionali riportano solo i contatti: scrivi da quella pagina chiedendo il PDF dell’AIP.' });
v('MU', 'DCA Mauritius', [L('eAIP Mauritius', 'https://civil-aviation.govmu.org/eAIP/eAIPMauritius/index.html')], el);
v('MA', 'ONDA', [L('AIP Marocco', 'https://siamaroc.onda.ma/')], el);
v('EH', 'ONDA ed ENAIRE', [L('AIP Marocco', 'https://siamaroc.onda.ma/'), L('AIP Spagna', 'https://aip.enaire.es/aip/')], el, { nota: 'Per l’ONU è un territorio non autonomo e non ha un AIP proprio. Gli aeroporti di El Aaiún e Dakhla sono nell’AIP del Marocco; lo spazio aereo rientra nella FIR Canarie, nell’AIP della Spagna.' });
a('MZ', 'IACM', [L('Aviazione civile del Mozambico', 'https://www.iacm.gov.mz/')], ok, { come: 'Il sito è stato rifatto e la sezione AIS non c’è più. L’AIP lo cura il gestore Aeroportos de Moçambique: chiedi come averlo scrivendo a geral@iacm.gov.mz.' });
v('NA', 'NCAA', [L('Pubblicazioni AIM della Namibia', 'https://ncaa.com.na/aimpub.php?pagetitle=AIMpub&cat=AIP%20Supplement')], el);
r('NG', 'NAMA', [L('Acquisto dei prodotti AIS', 'https://nama.gov.ng/purchasing-ais-products/')], el, { causa: 'a pagamento', motivo: 'L’AIP si compra: la pagina ufficiale del servizio AIS è quella per acquistare i prodotti.', come: 'Per condizioni e prezzo parti dalla pagina di NAMA.' });
a('ST', 'ENASA', [L('ENASA', 'https://enasa.st/')], el, { come: 'Gli elenchi internazionali portano solo alla home del gestore. Cerca la sezione AIS; se manca, chiedi il PDF via email.' });
r('SC', 'SCAA', [L('Pagina AIP delle Seychelles', 'https://www.scaa.sc/index.php/service-providers/aviation-services/e-ais/aip')], ok, { causa: 'a pagamento', motivo: 'L’AIP completo in PDF costa 75 dollari, più 25 dollari l’anno per gli emendamenti.', come: 'Si chiede via email ad ais@saa.sc.' });
v('SO', 'SCAA', [L('eAIP Somalia', 'https://aip.scaa.gov.so/index-en-GB.html')], ok, { nota: 'Online e aggiornato al 9 luglio 2026, nonostante il conflitto. Controlla sempre anche i NOTAM.' });
v('ZA', 'SACAA', [L('AIP Sudafrica', 'https://www.caa.co.za/industry-information/aeronautical-information/')], el);
v('SS', 'SSCAA', [L('AIP Sud Sudan', 'https://sscaa.gov.ss/publications/aip/')], ok, { nota: 'C’è il PDF completo, con ultimo aggiornamento di febbraio 2026.' });
a('SD', 'SCAA', [L('eAIP Sudan', 'https://scaa-aim.gov.sd/report/html/eAIP/EN-GEN-3.1.html'), L('Aviazione civile sudanese', 'https://scaa.gov.sd/')], no, { come: 'L’eAIP esiste, ma il sito fa una verifica del browser e al controllo si è fermato lì. Apri il link e aspetta qualche secondo.', nota: 'Il Paese è in guerra dall’aprile 2023: controlla la data di validità prima di fidarti dei dati.' });
r('TZ', 'TCAA', [L('Pagina AIP della TCAA', 'https://www.tcaa.go.tz/pages/aeronautical-information-publication-aip')], el, { causa: 'a pagamento', motivo: 'L’AIP è venduto dall’autorità e non risulta una versione gratuita online.', come: 'Per condizioni e prezzo parti dalla pagina della TCAA.' });
v('TN', 'OACA', [L('AIP Tunisia', 'https://www.oaca.nat.tn/fr/web/sia/publications')], el);
r('UG', 'UCAA', [L('AIM Uganda', 'https://aim.caa.co.ug/')], ok, { causa: 'a pagamento', motivo: 'L’autorità lo fornisce su carta, CD o eAIP con una quota annuale. Libero c’è solo il riepilogo dei NOTAM.', come: 'Per prezzi e abbonamento scrivi ad ais@caa.co.ug.' });
b('ZM', 'ZACL', [L('Pubblicazioni AIP Zambia', 'https://www.aim.zacl.co.zm/aip-publications'), L('Sito AIM Zambia', 'https://www.aim.zacl.co.zm/')], ok, { come: 'Apri la pagina delle pubblicazioni e crea un account con «Sign Up»: il sito dice che l’AIP si può scaricare. A pagamento è la copia spedita agli abbonati. L’iscrizione non è stata provata; se non basta, scrivi ad ais.lusaka@zacl.aero.', nota: 'L’ultimo emendamento annunciato sul sito vale dal 15 giugno 2023.' });
v('ZW', 'CAAZ', [L('AIP Zimbabwe', 'https://www.caaz.co.zw/aip/')], el);
v('RE YT', 'SIA (DGAC)', [L('AIP RUN, sul sito SIA', SIA)], el, { nota: 'È un dipartimento francese: sul sito SIA scegli l’AIP RUN.' });
v('SH', 'ATNS', [L('AIM di Sant’Elena (ATNS)', 'https://atns.com/products-services/aim/aeronautical-information-managementst-helena-airport/7448/')], el, { nota: 'L’informazione aeronautica è curata dal servizio sudafricano ATNS.' });

/* ---------------- Americhe ---------------- */
v('US', 'FAA', [FAA, L('Chart Supplement (schede aeroporti)', 'https://www.faa.gov/air_traffic/flight_info/aeronav/digital_products/dafd/')], ok, { nota: 'I dati dei singoli aeroporti sono soprattutto nei Chart Supplement, anche questi gratuiti.' });
v('PR VI', 'FAA', [FAA, L('Chart Supplement (schede aeroporti)', 'https://www.faa.gov/air_traffic/flight_info/aeronav/digital_products/dafd/')], ok, { nota: 'Vale l’AIP degli Stati Uniti; gli aeroporti sono nel Chart Supplement della FAA.' });
v('CA', 'NAV CANADA', [L('AIP Canada', 'https://www.navcanada.ca/en/aeronautical-information/aip-canada.aspx')], ok, { nota: 'Tre PDF gratuiti, validi dal 24 dicembre 2026 al 18 febbraio 2027. Le procedure strumentali sono a parte, nel Canada Air Pilot, a pagamento.' });
r('MX', 'SENEAM', [L('Prezzi e contatti (SENEAM)', 'https://www.gob.mx/seneam/acciones-y-programas/aip-manual'), L('Portale AIP México', 'https://www.seneam.gob.mx/AIPMEXICO/aip')], ok, { causa: 'a pagamento', motivo: 'Si paga: 2.728 pesos per la pubblicazione completa e 1.364 l’anno per gli aggiornamenti. L’account sul portale si crea solo con il numero di manuale di chi l’ha comprato.', come: 'Per acquistarlo contatta SENEAM dalla pagina dei prezzi.' });
v('BM', 'Bermuda Airport Authority', [L('AIP Bermuda', 'https://www.airportauthority.bm/ais/aeronautical-info-publication.html')], el);
v('PM', 'SIA (DGAC)', [L('AIP CAR/SAM/NAM, sul sito SIA', SIA)], el, { nota: 'È un territorio francese: sul sito SIA scegli l’AIP CAR/SAM/NAM.' });
v('BZ CR SV GT HN NI', 'COCESNA', [L('eAIP America centrale', 'https://www.cocesna.org/aipca/history.html')], el, { nota: 'COCESNA pubblica gli eAIP di sei Paesi: Belize, Costa Rica, El Salvador, Guatemala, Honduras e Nicaragua.' });
v('PA', 'AAC', [L('AIP Panama', 'https://www.aeronautica.gob.pa/ais-aip/')], el);
v('BS', 'BANSA', [L('AIP Bahamas', 'https://bansabahamas.com/aip.html')], el);
a('CU', 'ECNA', [L('AIP Cuba', 'https://aismet.avianet.cu/html/aip.html')], no, { come: 'L’AIP è sul portale AIS/MET cubano, che però al controllo non rispondeva dall’estero. Riprova in orari diversi.' });
v('DO', 'IDAC', [L('AIP Repubblica Dominicana', 'https://aip.sna.gob.do/')], el);
a('HT', 'OFNAC', [L('Pagina IAIP di OFNAC', 'https://ofnac.gouv.ht/IAIP.php?lang=fr')], ok, { come: 'La pagina ufficiale si apre, ma l’AIP completo non c’è: trovi solo le carte di rotta del 2021 e qualche NOTAM. Per il resto scrivi a info@ofnac.gouv.ht.' });
b('JM', 'JCAA', [L('Registrazione al portale E-PUBs', 'https://aim.jcaa.aero/client/register'), L('AIM Giamaica', 'https://www.jcaa.gov.jm/aeronautical-information-management/')], ok, { come: 'Registrati sul portale E-PUBs della JCAA, dove sono raccolte le pubblicazioni valide. La pagina ufficiale non parla di costi.' });
v('KY', 'Cayman Islands Airports Authority', [L('AIP Cayman', 'https://www.caymanairports.com/aeronautical-information-publication')], el);
a('TC', 'TCIAA', [L('AIP Turks e Caicos', 'http://tciairports.com/tci-aip/')], el, { come: 'La pagina esiste ma è protetta da password: va chiesta all’autorità aeroportuale delle isole (TCIAA).' });
r('AG AI BB DM GD KN LC MS TT VC VG', 'Piarco AIS (TTCAA)', [L('Modulo per l’AIP dei Caraibi orientali', 'https://caa.gov.tt/eaip-acquisition-form/')], ok, { causa: 'a pagamento', motivo: 'L’AIP dei Caraibi orientali è gratis solo per le autorità statali che lo scambiano con Piarco. Tutti gli altri devono comprare l’abbonamento annuale.', come: 'Compila il modulo scegliendo «Purchase»: il prezzo non è indicato, lo comunicano loro.' });
v('AW BQ CW SX', 'DC-ANSP', [L('eAIP Caraibi olandesi', 'https://dc-ansp.org/eAIS/eaip-dutch-caribbean/')], el, { nota: 'Aruba, Bonaire, Curaçao, Saba, Sint Eustatius e Sint Maarten hanno un AIP unico.' });
v('GP MQ BL MF GF', 'SIA (DGAC)', [L('AIP CAR/SAM/NAM, sul sito SIA', SIA)], el, { nota: 'È un territorio francese: sul sito SIA scegli l’AIP CAR/SAM/NAM.' });
v('AR', 'ANAC ed EANA', [L('AIP Argentina', 'https://ais.anac.gob.ar/aip')], el);
a('BO', 'NAABOL', [L('AIP Bolivia', 'http://ais.naabol.gob.bo/')], no, { come: 'EUROCONTROL lo dà online sul sito di NAABOL, un altro elenco lo segnala a pagamento; al controllo il sito non rispondeva. Riprova dal link e, se non si apre, scrivi a NAABOL.' });
v('BR', 'DECEA', [L('AISWEB Brasile', 'https://aisweb.decea.mil.br/')], el);
v('CL', 'DGAC', [L('AIP Cile', 'https://aipchile.dgac.gob.cl/')], el);
v('CO', 'Aerocivil', [L('eAIP Colombia', 'https://eaip-colombia.atnaerocivil.gov.co/eaip/default.html'), L('Pagina di Aerocivil', 'https://www.aerocivil.gov.co/proveedor_servicios/')], el);
v('EC', 'DGAC', [L('AIP Ecuador (IFIS)', 'https://www.ais.aviacioncivil.gob.ec/ifis3/')], el);
v('FK', 'Falkland Islands Government', [L('AIP Falkland', 'https://www.falklands.gov.fk/civilaviation/aip/information')], el);
v('GY', 'GCAA', [L('AIP Guyana', 'https://www.gcaa-gy.org/guyana-aip.html')], el);
v('PY', 'DINAC', [L('AIP Paraguay', 'https://www.dinac.gov.py/v3/index.php/ais/aip-paraguay')], el);
v('PE', 'CORPAC', [L('AIP Perù', 'https://www.gob.pe/institucion/corpac/colecciones/13711-informacion-aeronautica-aip')], el);
v('SR', 'Civil Aviation Department', [L('AIS Suriname', 'https://cadsur.sr/ais/')], el);
v('UY', 'DINACIA', [L('AIP Uruguay', 'https://www.dinacia.gub.uy/ais/aip-uruguay')], ok);
a('VE', 'INAC', [L('eAIP Venezuela', 'https://www.inac.gob.ve/eaip/history-en-GB.html')], ok, { come: 'Il sito si apre senza account, ma è fermo: l’ultima edizione caricata vale dal 28 dicembre 2023. Va bene per farsi un’idea, non come dato attuale. Per la versione in vigore bisogna chiedere all’INAC.' });

/* ---------------- Oceania ---------------- */
v('AU', 'Airservices Australia', [L('AIP Australia', 'https://www.airservicesaustralia.com/aip/aip.asp')], el, { nota: 'Prima di entrare chiede di accettare le condizioni d’uso.' });
v('NF', 'Airservices Australia', [L('AIP Australia', 'https://www.airservicesaustralia.com/aip/aip.asp')], el, { nota: 'Norfolk è nell’AIP dell’Australia.' });
v('NZ', 'Aeropath', [L('AIP Nuova Zelanda', 'https://www.aip.net.nz/')], el);
a('FJ', 'Fiji Airports', [L('AIS Online', 'https://airportsfiji.com/ais-fiji/')], ok, { come: 'Il portale chiede nome utente e password e non offre l’iscrizione: l’account va chiesto a Fiji Airports.' });
a('PG', 'NiuSky Pacific', [L('AIP Papua Nuova Guinea', 'https://www.niuskypacific.com.pg/home/ais-publications/aip/')], ok, { come: 'Nella pagina premi «View»: l’AIP è un file su Google Drive. La pagina non dice di quando è l’edizione ed è ferma al gennaio 2022: guarda la data dentro il documento.' });
r('SB', 'CAASI', [L('Negozio online CAASI', 'https://caasi.gov.sb/caasi-store')], ok, { causa: 'a pagamento', motivo: 'L’AIP si compra e il negozio online non è ancora attivo: la pagina dice «Not Yet Available».', come: 'Contatta l’autorità (CAASI) al +677 36563 o dalla pagina dei contatti.' });
const PAC = (id, nome, slug) => v(id, 'Aeropath', [L('AIP ' + nome, 'https://shop.aeropath.aero/collections/' + slug)], ok, { nota: 'I documenti si aprono dai link in pagina, senza account. L’avviso di chiusura fino all’11 gennaio 2027 riguarda gli ordini del negozio.' });
PAC('CK', 'Isole Cook', 'cook-islands'); PAC('NR', 'Nauru', 'nauru'); PAC('NU', 'Niue', 'niue'); PAC('WS', 'Samoa', 'samoa'); PAC('TO', 'Tonga', 'tonga'); PAC('VU', 'Vanuatu', 'vanuatu');
a('KI TV', 'Aeropath', [L('Pacific AIP', 'https://shop.aeropath.aero/collections/the-pacific-aip')], ok, { come: 'EUROCONTROL rimanda al Pacific AIP di Aeropath, ma al controllo lì non c’era un documento per questo Paese. Scrivi ad Aeropath, che cura gli AIP della zona, chiedendo dove trovarlo.' });
v('NC', 'SIA (DGAC)', [L('AIP PAC-N, sul sito SIA', SIA)], el, { nota: 'Sul sito SIA scegli l’AIP PAC-N.' });
v('WF', 'SIA (DGAC)', [L('AIP PAC-N, sul sito SIA', SIA)], el, { nota: 'Sul sito SIA scegli l’AIP PAC-N.' });
v('PF', 'SIA (DGAC)', [L('AIP PAC-P, sul sito SIA', SIA)], el, { nota: 'Sul sito SIA scegli l’AIP PAC-P.' });
v('GU MP', 'FAA', [FAA, CSP], ok, { nota: 'Vale l’AIP degli Stati Uniti; gli aeroporti sono nel Chart Supplement Pacific.' });
v('AS', 'FAA', [L('AIP Samoa Americane (FAA)', 'https://www.faa.gov/air_traffic/publications/atpubs/aip_html/part3_ad_2.0_american_samoa.html'), CSP], el, { nota: 'È una sezione dell’AIP degli Stati Uniti.' });
a('FM', 'DCA Micronesia', [CSP, L('Aeroporti della Micronesia', 'https://www.tci.gov.fm/civilaviation/pohnpei.html')], el, { come: 'Non risulta un AIP online. Schede, carte e procedure degli aeroporti sono però nel Chart Supplement Pacific della FAA: scarica gratis il PDF «CS PAC».' });
a('MH', 'DCA Isole Marshall', [CSP, L('Pagina Facebook dell’autorità', 'https://www.facebook.com/RMIDCA/')], el, { come: 'Gli elenchi riportano solo la pagina Facebook dell’autorità. Schede, carte e procedure degli aeroporti sono però nel Chart Supplement Pacific della FAA: scarica gratis il PDF «CS PAC».' });
a('PW', 'Aviazione civile di Palau', [CSP], el, { come: 'Non risulta un sito con l’AIP. Scheda, carte e procedure dell’aeroporto sono però nel Chart Supplement Pacific della FAA: scarica gratis il PDF «CS PAC».' });

export const meta = { versione: '0.2', dati_del: OGGI };

export const aree = {
  'Europa': 'AL AD AM AZ AT BY BE LU BA BG HR CY CZ DK FO EE FI AX FR MC GE DE GI GR HU IS IE IT SM VA XK LV CH LI LT MT MD ME RS NL MK NO PL PT RO RU SK SI ES SE TR UA GB GG IM JE',
  'Medio Oriente': 'BH IR IQ IL JO KW LB OM PS QA SA SY AE YE',
  'Asia': 'AF BD BT BN KH CN HK MO IN ID JP KZ KG KP KR LA MY MV MN MM NP PK PH SG LK TW TJ TM TH TL UZ VN',
  'Africa': 'BJ BF CM CF TD KM CG CI GQ GA GW MG ML MR NE SN TG RW DZ AO BW BI CV CD DJ EG ER SZ ET GM GH GN LR SL KE LS LY MW MU MA EH MZ NA NG ST SC SO ZA SS SD TZ TN UG ZM ZW RE YT SH',
  'Nord e Centro America': 'US CA GL MX BM PM BZ CR SV GT HN NI PA BS CU DO HT JM KY TC AG AI BB DM GD KN LC MS TT VC VG AW BQ CW SX GP MQ BL MF PR VI',
  'Sud America': 'AR BO BR CL CO EC FK GF GY PY PE SR UY VE',
  'Oceania': 'AU NF NZ FJ PG SB CK NR NU WS TO VU KI TV NC WF PF GU MP AS FM MH PW',
};
export const nomi = {
  MC: 'Monaco', JE: 'Jersey', CZ: 'Cechia', US: 'Stati Uniti', FM: 'Micronesia', CD: 'RD Congo', CG: 'Congo', MM: 'Myanmar', SS: 'Sud Sudan', FK: 'Falkland (Malvine)', SZ: 'Eswatini',
  GF: 'Guyana francese', GP: 'Guadalupa', MQ: 'Martinica', RE: 'Riunione', YT: 'Mayotte', BQ: 'Caraibi Olandesi (BES)', SX: 'Sint Maarten', IM: 'Isola di Man', PS: 'Palestina', KG: 'Kirghizistan', VI: 'Isole Vergini americane', VG: 'Isole Vergini britanniche', CF: 'Rep. Centrafricana', DO: 'Rep. Dominicana', MP: 'Marianne Settentrionali', TC: 'Turks e Caicos', PM: 'Saint-Pierre e Miquelon', GQ: 'Guinea Equatoriale', AE: 'Emirati Arabi Uniti', KY: 'Isole Cayman', CK: 'Isole Cook', MH: 'Isole Marshall', SB: 'Isole Salomone', AX: 'Isole Åland', NF: 'Isola Norfolk', FO: 'Isole Fær Øer', VA: 'Città del Vaticano', SH: 'Sant’Elena e Ascensione',
};
export const alias = {
  GB: 'Inghilterra Scozia Galles Gran Bretagna UK United Kingdom', US: 'USA America United States Alaska Hawaii', NL: 'Olanda Holland Netherlands', CZ: 'Repubblica Ceca Czechia', MM: 'Birmania Burma', BT: 'Paro VQPR', AE: 'Dubai Abu Dhabi UAE', KR: 'Korea Seul', KP: 'Korea Pyongyang', CI: 'Ivory Coast', CV: 'Cabo Verde', SZ: 'Swaziland', MK: 'Macedonia', PT: 'Azzorre Madeira', ES: 'Baleari Canarie', CD: 'Zaire Kinshasa', CG: 'Brazzaville', TL: 'Timor Leste', TR: 'Turkiye', CN: 'China Pechino', JP: 'Japan Tokyo', DE: 'Germany', CH: 'Switzerland', GR: 'Greece', HR: 'Croatia', SA: 'Saudi', FK: 'Malvinas', VA: 'Santa Sede', PF: 'Tahiti Bora Bora', NC: 'New Caledonia', GL: 'Greenland', FO: 'Faroe', IE: 'Eire', BY: 'Belarus', MD: 'Moldova', LK: 'Ceylon', BQ: 'Bonaire Saba Sint Eustatius', KY: 'Cayman',
};
