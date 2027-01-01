#!/usr/bin/env python3
"""Builds step-plan.json: the STEP 2027 day plan used by step.js (Plan tab), the calendar and the wall chart.
Weekly update: when the official STEP sheet of a week arrives, put its topics in OFFICIAL and run again.
b1 = 7:30-9:30, b2 = 10:30-1:00. From 1 March (office days): b1 = 7:00-9:00, evening 8:00-11:30. Anything not in OFFICIAL is marked provisional (subject dates are official, topic order is ours)."""
import json, datetime as dt, os
D = lambda s: dt.date.fromisoformat(s)
OFFICIAL = {  # date: (b1 subject, b1 topic, b2 subject, b2 topic)
 '2026-12-30': ('Economy', 'Microeconomics: consumer theory, demand, supply and equilibrium, production and costs, market structures', 'Geography', 'Universe and Earth; interior, earthquakes, volcanoes, plate tectonics; origin of the Earth, geological time, motions'),
 '2026-12-31': ('Economy', 'Macroeconomics and national income: circular flow, aggregate demand, output gaps, GDP estimation', 'Geography', 'Rocks, geomorphic processes, landforms: minerals, weathering, erosion, fluvial to coastal landforms'),
 '2027-01-01': ('Economy', 'Unemployment and labour: workforce structure, formal and informal economy, labour laws', 'Geography', 'Atmosphere to precipitation; weather systems: heat budget, circulation, air masses, fronts, cyclones'),
 '2027-01-02': ('Economy', 'Poverty, inequality and human development; inflation: poverty alleviation, price indices, Phillips curve', 'Geography', 'World climates and biomes; oceanography: Koppen, ocean relief, properties and movements'),
}
def seq(start, subj, topics, skip=(6,)):
    d, out = D(start), {}
    for t in topics:
        while d.weekday() in skip: d += dt.timedelta(1)
        out[d.isoformat()] = (subj, t); d += dt.timedelta(1)
    return out
ECO = seq('2027-01-04', 'Economy', [
 'Money and monetary policy: money supply, multiplier, CRR, SLR, repo, OMO, MPC',
 'Banking 1: types of banks, NBFCs, payment systems, UPI and digital rupee',
 'Banking 2: Basel norms, NPAs, priority sector, financial inclusion, RBI role',
 'Financial markets 1: money market, G-secs, T-bills, CP, CD, call money',
 'Financial markets 2: bonds, equity, AIF, InvIT, SEBI, tokenisation, BRSR',
 'Fiscal policy 1: budget, receipts and expenditure, deficits with numericals',
 'Fiscal policy 2: taxes, GST, Finance Commission, FRBM, public debt',
 'International economics 1: BoP, forex reserves, exchange rate, NEER and REER, external debt',
 'International economics 2: IMF, World Bank, WTO, AIIB, trade agreements',
 'Industry and infrastructure: MSME, CSR, ports, railways, highways, corridors',
 'Energy, service sector, pension and insurance, growth and development',
 'Reforms and planning, inclusive growth; full Economy PYQ sweep'])
GEO = seq('2027-01-04', 'Geography', [
 'Physiography and location of India: ranges, peaks, passes, coasts, islands',
 'Drainage of India: river systems, tributaries in order, lakes, waterfalls, reservoirs',
 'Climate of India and natural vegetation: monsoon, IOD, El Nino, forest types',
 'Soils of India; mineral resources: critical minerals, rare earths, mining rules',
 'Energy resources and industries: coal, oil, solar, nuclear, green hydrogen',
 'Population and urbanisation; full Geography PYQ sweep and map revision'])
SNT = seq('2027-01-11', 'Science & Tech', [
 'IT and computers 1: AI, machine learning, big data, cloud, internet basics',
 'IT and computers 2: semiconductors, quantum, blockchain, 5G and 6G, cyber security',
 'Space 1: orbits, launch vehicles (PSLV, GSLV, LVM3, SSLV), satellites',
 'Space 2: ISRO and world missions, NavIC, space terms',
 'Defence 1: missiles, air defence, radars, drones',
 'Defence 2: aircraft, ships, submarines, military exercises',
 'Biotechnology 1: DNA, genes, gene editing, GM crops',
 'Biotechnology 2: stem cells, vaccines, mRNA, biosimilars',
 'Human health and diseases: viruses, bacteria, immunity, nutrition',
 'Nuclear and energy technology: fission, fusion, three-stage programme, batteries, fuel cells',
 'Basic science in daily life: physics, chemistry, biology, new materials',
 'Science and Technology PYQ sweep and weak areas'])
ENV = seq('2027-01-25', 'Environment', [
 'Ecology 1: ecosystem, food chain and web, pyramids, succession',
 'Ecology 2: nutrient cycles, species interactions, aquatic ecosystems',
 'Biodiversity 1: levels, hotspots, IUCN Red List categories',
 'Biodiversity 2: species in news, endemic and invasive species',
 'Protected areas: national parks, sanctuaries, biosphere and tiger reserves',
 'Wetlands and Ramsar sites, mangroves, coral reefs',
 'Pollution 1: air pollution, AQI, NCAP, ozone, acid rain',
 'Pollution 2: water, soil, plastic, e-waste, hazardous waste',
 'Climate change 1: greenhouse gases, global warming, carbon cycle',
 'Mapping 1: national parks and tiger reserves',
 'Mapping 2: Ramsar sites and biosphere reserves',
 'Mapping 3: mangroves, corals, hotspots, hill ranges',
 'Climate change 2: UNFCCC, Kyoto, Paris, COP outcomes, carbon markets',
 'Conventions: CBD, CITES, CMS, Basel, Stockholm, Minamata',
 'Laws: Wildlife, Forest, Environment, Air and Water Acts',
 'Institutions and EIA: NGT, CPCB, NBA, WII, clearance process',
 'Sustainable development, renewable energy, green finance',
 'Environment PYQ sweep and weak areas'])
POL = seq('2027-02-08', 'Polity', [
 'Making of the Constitution, Preamble, salient features, Schedules',
 'Union and its territory, citizenship',
 'Fundamental Rights 1: Articles 12 to 18',
 'Fundamental Rights 2: Articles 19 to 22',
 'Fundamental Rights 3: Articles 23 to 35, writs',
 'Directive Principles and Fundamental Duties',
 'Amendment and basic structure',
 'President, Vice-President, Governor',
 'Prime Minister, Council of Ministers, Chief Minister, Attorney General',
 'Parliament 1: composition, sessions, officers, privileges',
 'Parliament 2: bills, budget, motions',
 'Parliament 3: committees; State legislature',
 'Judiciary: Supreme Court, High Courts, tribunals, PIL',
 'Federalism: Centre-State relations, emergency provisions',
 'Local government; Fifth and Sixth Schedules, Union Territories',
 'Constitutional bodies: ECI, UPSC, CAG, Finance Commission and others',
 'Non-constitutional bodies: NITI Aayog, NHRC, CIC, CVC, Lokpal',
 'Elections, RPA, anti-defection; full Polity PYQ sweep'])
MOD = seq('2027-02-15', 'Modern History', [
 'Advent of Europeans and British expansion',
 'Economic impact of British rule, land revenue systems',
 'Socio-religious reform movements, education and press',
 'Revolt of 1857; tribal and peasant movements',
 'Constitutional developments: 1773 to 1935 Acts',
 'Congress, Moderates and Extremists, Swadeshi',
 'Home Rule, Rowlatt, Jallianwala Bagh, Non-Cooperation',
 'Simon Commission, Nehru Report, Civil Disobedience, Round Tables',
 'Government of India Act 1935, provincial ministries',
 'Second World War, Cripps, Quit India, INA',
 'Cabinet Mission, Partition and independence',
 'Modern History PYQ sweep and personalities'])
G1 = seq('2027-01-18', 'Group-I revision', [
 'Polity 1: Fundamental Rights, DPSP, Parliament, President',
 'Polity 2: States, federalism, local bodies, commissions',
 'Modern India: 1857 to 1947 quick revision',
 'Andhra Pradesh: history, culture and the Reorganisation Act, 2014',
 'Andhra Pradesh: economy and geography; Economy short notes',
 'Final pass: aptitude formulas, current affairs, mistake list'])
G2 = seq('2027-01-25', 'Group-II revision', [
 'Ancient India 1: Indus Valley, Vedic age',
 'Ancient India 2: Buddhism, Jainism, Mauryas, Guptas',
 'Medieval India 1: Delhi Sultanate, Vijayanagara',
 'Medieval India 2: Mughals, Bhakti and Sufi',
 'Modern India 1: Europeans, 1857, reform movements',
 'Modern India 2: national movement 1885 to 1947',
 'Geography 1: physical geography',
 'Geography 2: India and Andhra Pradesh',
 'Indian Society 1: structure, caste, tribe, family',
 'Indian Society 2: social issues and welfare mechanisms',
 'Mental ability: reasoning and numeracy',
 'Current affairs and one timed Group-II paper'])
# which track sits in which block
def pick(d):
    k = d.isoformat()
    if k in OFFICIAL: o = OFFICIAL[k]; return (o[0], o[1]), (o[2], o[3]), 'official'
    b1 = ECO.get(k) or (SNT.get(k) if k >= '2027-01-18' else None) or POL.get(k) or ENV.get(k)
    b2 = GEO.get(k) or (SNT.get(k) if k < '2027-01-18' else None) or G1.get(k) or G2.get(k) or (ENV.get(k) if k >= '2027-02-08' else None) or MOD.get(k)
    return b1, b2, 'provisional'
W0 = D('2026-12-28')
days = []
d = D('2026-12-30')
while d <= D('2027-02-28'):
    k = d.isoformat(); w = (d - W0).days // 7 + 1
    x = dict(d=k, w=w)
    if k == '2027-01-24': x.update(kind='exam', ex='APPSC Group-I Screening Test', et='10:00 am to 12:00 pm and 2:00 to 4:00 pm')
    elif k == '2027-02-21': x.update(kind='exam', ex='APPSC Group-II Screening Test', et='10:30 am to 1:00 pm')
    elif d.weekday() == 6: x['kind'] = 'sun'
    else:
        a, b, src = pick(d); x.update(kind='day', b1=dict(s=a[0], t=a[1]), b2=dict(s=b[0], t=b[1]), src=src)
        x['mq'] = ('APPSC Group-I previous papers, timed' if '2027-01-18' <= k <= '2027-01-23' else 'APPSC Group-II previous papers, timed' if '2027-02-15' <= k <= '2027-02-20' else 'PYQs and MCQs on today\'s two topics')
        if k in ('2027-01-23', '2027-02-20'): x['bl'] = dict(r='Exam-eve revision: %s mistake list, hall ticket, pens, travel' % ('Group-I' if k < '2027-02' else 'Group-II'))
        if k in ('2027-01-25', '2027-02-22'): x['bl'] = dict(r='STEP Sunday test of week %d (moved from the exam day) + analysis' % (w - 1), test=w - 1)
    days.append(x); d += dt.timedelta(1)
R = lambda a, b, *s: dict(a=a, b=b, s=list(s))
ranges = [R('2026-12-29','2026-12-29','Orientation session'), R('2026-12-30','2027-01-09','Geography','Economy'), R('2027-01-11','2027-01-16','Science & Tech','Economy'),
 R('2027-01-18','2027-01-23','Science & Tech'), R('2027-01-25','2027-02-03','Environment'), R('2027-02-04','2027-02-06','Environment (mapping)'), R('2027-02-08','2027-02-13','Environment','Polity'),
 R('2027-02-15','2027-02-27','Modern History','Polity'), R('2027-03-01','2027-03-06','CSAT'), R('2027-03-08','2027-03-20','Ancient, Medieval, Art & Culture','CSAT'), R('2027-03-22','2027-03-27','Mapping'),
 R('2027-03-29','2027-03-31','Reserve days'), R('2027-04-01','2027-04-03','Polity'), R('2027-04-05','2027-04-07','Economy'), R('2027-04-08','2027-04-10','Geography'), R('2027-04-12','2027-04-14','Science & Tech'),
 R('2027-04-15','2027-04-17','Modern History'), R('2027-04-19','2027-04-21','Environment'), R('2027-04-22','2027-04-24','Ancient, Medieval, Art & Culture'), R('2027-04-26','2027-04-27','Mapping'), R('2027-04-28','2027-04-29','Polity'),
 R('2027-04-30','2027-05-01','Economy'), R('2027-05-03','2027-05-04','Geography'), R('2027-05-05','2027-05-06','Science & Tech'), R('2027-05-07','2027-05-08','Modern History'), R('2027-05-09','2027-05-10','Environment'),
 R('2027-05-11','2027-05-12','Ancient, Medieval, Art & Culture'), R('2027-05-13','2027-05-14','Mapping'), R('2027-05-15','2027-05-15','Polity'), R('2027-05-16','2027-05-16','Economy'), R('2027-05-17','2027-05-17','Geography'),
 R('2027-05-18','2027-05-18','Science & Tech'), R('2027-05-19','2027-05-19','Modern History'), R('2027-05-20','2027-05-20','Environment'), R('2027-05-21','2027-05-21','Ancient, Medieval, Art & Culture'), R('2027-05-22','2027-05-22','Mapping')]
dates = [dict(d='2027-01-13', t='UPSC CSE 2027 notification due: apply'),
 dict(d='2027-01-24', t='APPSC Group-I Screening Test', x=1),
 dict(d='2027-02-02', t='UPSC CSE 2027: last date to apply'), dict(d='2027-02-21', t='APPSC Group-II Screening Test', x=1), dict(d='2027-02-28', t='Last day of study leave'), dict(d='2027-05-23', t='UPSC CSE Prelims 2027', x=1)]
# ---- office days from 1 March: 7:00-9:00 (b1) and 8:00-11:30 pm (Sociology or second STEP block, then an MCQ hour)
AM = 'Ancient, Medieval, Art & Culture'
OFF = {}
OFF.update(seq('2027-03-01', 'CSAT', [
 'Reading comprehension: method, assumption, inference, central idea',
 'Number system: divisibility, remainders, factors, HCF and LCM',
 'Percentage, ratio, profit and loss, averages, mixtures',
 'Time and work, time speed distance, trains, pipes',
 'Reasoning 1: series, coding, directions, blood relations, seating',
 'Reasoning 2: syllogism, statements, permutations, probability']))
OFF.update(seq('2027-03-08', AM, [
 'Stone Age and Indus Valley Civilisation', 'Vedic age and Mahajanapadas', 'Buddhism, Jainism and other sects', 'Mauryas: administration, edicts, Dhamma',
 'Post-Mauryas and Sangam age', 'Guptas and Harshavardhana', 'Early medieval kingdoms and Cholas; Delhi Sultanate', 'Vijayanagara, Bahmani and regional kingdoms; Mughals and Marathas',
 'Bhakti and Sufi movements; philosophy and literature', 'Architecture: stupas, caves, temples, Indo-Islamic', 'Sculpture, painting, music, dance, theatre, puppetry', 'UNESCO sites, GI tags, festivals; full PYQ sweep']))
OFF.update(seq('2027-03-22', 'Mapping', [
 'World 1: Europe, Mediterranean, Black Sea region', 'World 2: West Asia and Central Asia', 'World 3: Africa', 'World 4: East and South-East Asia, straits and seas',
 'India 1: rivers, passes, peaks, lakes, ports', 'India 2: national parks, Ramsar sites, minerals, tribes']))
OFF.update(seq('2027-03-29', 'Reserve days', ['Finish what is pending from STEP 1', 'Weak topics from the mistake list', 'One full mock with analysis']))
MQM = ['Quant set 1: numbers, percentage, ratio', 'Quant set 2: time, work, speed', 'Comprehension set 1', 'Reasoning set 1: series, coding, seating', 'Quant set 3: averages, mixtures, interest', 'Comprehension set 2',
 'Reasoning set 2: syllogism, statements', 'Permutations, combinations, probability', 'Data interpretation and sufficiency', 'Comprehension set 3', 'Mixed set, timed', 'One full CSAT paper, part by part']
CS = seq('2027-03-08', 'CSAT', MQM)
PARTS = {
 'Polity': ['Constitution, Preamble, Fundamental Rights, DPSP', 'President, PM, Parliament, State government', 'Judiciary, federalism, local government, bodies, elections'],
 'Economy': ['National income, unemployment, poverty, inflation', 'Money, banking, financial markets', 'Budget, taxes, external sector, industry, infrastructure'],
 'Geography': ['Physical geography: Earth, atmosphere, oceans', 'India: physiography, rivers, climate, soils', 'Resources, industries, population'],
 'Science & Tech': ['IT, computers, space', 'Defence, nuclear and energy', 'Biotechnology, health, basic science'],
 'Modern History': ['1757 to 1857: expansion, economy, revolts', '1858 to 1918: reform, Congress, Swadeshi', '1919 to 1947: Gandhian era to independence'],
 'Environment': ['Ecology and biodiversity', 'Protected areas, species, wetlands, pollution', 'Climate change, conventions, laws, institutions'],
 AM: ['Ancient India', 'Medieval India', 'Art and culture'],
 'Mapping': ['World map', 'India map']}
def rev(k):
    r = [z for z in ranges if z['a'] >= '2027-04-01' and z['a'] <= k <= z['b']]
    if not r: return None
    z = r[0]; s = z['s'][0]; i = (D(k) - D(z['a'])).days; n = (D(z['b']) - D(z['a'])).days + 1; p = PARTS[s]
    # Sunday 2 May is not a study slot of a range; the ranges themselves skip Sundays except 9 and 16 May
    no = 1 if k < '2027-04-28' else 2 if k < '2027-05-15' else 3
    if n == 1: t = 'whole subject from short notes'
    elif n == 2 and len(p) == 3: t = [p[0] + '; ' + p[1].split(',')[0].split(':')[0], p[1] + '; ' + p[2]][i]
    else: t = p[i]
    return no, s, t
d = D('2027-03-01')
while d <= D('2027-05-22'):
    k = d.isoformat(); w = (d - W0).days // 7 + 1; x = dict(d=k, w=w); wd = d.weekday()
    if k <= '2027-03-31':
        if wd == 6: x['kind'] = 'sun'
        else:
            s, t = OFF[k]; c = CS.get(k)
            x.update(kind='off', b1=dict(s=s, t=t), pm=dict(s=s, t='PYQs and short notes: ' + t), mq=('CSAT: ' + c[1]) if c else 'PYQs and MCQs on the morning topic', src='provisional')
    else:
        r = rev(k)
        if wd == 6: x['kind'] = 'sun'; x.update(dict(ts='Revision %d, %s: %s' % r) if r else dict(ts='Revision and free test, with analysis'))
        else:
            no, s, t = r
            x.update(kind='rev', b1=dict(s=s, t='Revision %d: %s' % (no, t)), b2=dict(s=s, t='Revision %d: PYQs and weak points of the morning topic' % no), mq='Timed mini-test on the day\'s subject, 30 questions', src='provisional')
    days.append(x); d += dt.timedelta(1)
days.append(dict(d='2027-05-23', w=21, kind='exam', sk='final', ex='UPSC CSE Prelims 2027', et='see the admit card for timings'))
plan = dict(v=1, built=dt.date.today().isoformat(), start='2027-01-02', end='2027-05-22', leave='2027-02-28', exam='2027-05-23', officialWeeks=[1],
 catchup=['2026-12-30', '2026-12-31', '2027-01-01'],
 backlog=[dict(s='Geography', n=10), dict(s='CSAT', n=17), dict(s='Indian Society', n=9), dict(s='Ethics', n=16)], soc=81,
 slots=dict(day=[['wk','07:00','07:30','Wake up, sunlight, easy recall'],['b1','07:30','09:30','Hardest subject'],['b2','10:30','13:00','Second deep block'],['mq','15:30','16:30','MCQs and PYQs'],['bl','16:30','19:30','Backlog lecture'],['so','21:00','23:30','Sociology lecture'],['rc','23:30','24:00','Recap and tomorrow\'s list']],
  sun=[['wk','07:00','07:30','Wake up, sunlight, recall'],['ts','07:30','10:30','Weekly test and analysis'],['l1','11:30','14:00','Life 1'],['l2','15:30','18:30','Life 2'],['so','21:00','23:30','Sociology lecture'],['rc','23:30','24:00','Recap and tomorrow\'s list']],
  exam=[['wk','07:00','07:30','Wake up, light recall'],['ex','10:00','16:00','Exam'],['so','21:00','23:30','Sociology lecture'],['rc','23:30','24:00','Recap and tomorrow\'s list']],
  off=[['wk','06:30','07:00','Wake up, sunlight, recall'],['b1','07:00','09:00','Study slot 1, before office'],['so','20:00','22:30','Study slot 2, Sociology'],['mq','22:30','23:30','Study slot 2, PYQs and MCQs'],['rc','23:30','24:00','Recap and tomorrow\'s list']],
  rev=[['wk','06:30','07:00','Wake up, sunlight, recall'],['b1','07:00','09:00','Study slot 1, before office'],['b2','20:00','22:30','Study slot 2, revision'],['mq','22:30','23:30','Study slot 2, mini-test'],['rc','23:30','24:00','Recap and tomorrow\'s list']],
  final=[['wk','06:30','07:00','Wake up, calm recall'],['ex','09:30','16:30','Exam']]),
 days=days, ranges=ranges, dates=dates)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'step-plan.json')
if __name__ == '__main__':
    for x in days:
        if x['kind'] == 'day': assert x['b1']['s'] and x['b2']['s'], x
    json.dump(plan, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(days), 'days'); [print(x['d'], x['kind'], x.get('b1', {}).get('s'), '|', x.get('b2', {}).get('s'), '|', x.get('bl')) for x in days]
