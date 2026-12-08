// 상황/행위별 처치/재료 SET (실제 EHR 화면 구성에 맞춘 연습용 목록). kind: act = 처치(행위) 처방, mat = 재료
export type SetItem = { code: string; name: string; kind: 'act' | 'mat'; comment?: string };
export type MatSet = { name: string; items: SetItem[] };
const A = (code: string, name: string, comment = ''): SetItem => ({ code, name, kind: 'act', comment });
const M = (code: string, name: string, comment = ''): SetItem => ({ code, name, kind: 'mat', comment });

export const MAT_SETS: MatSet[] = [
  { name: '★ 신환', items: [
    M('X06363', 'I.V. CATHETER / 20G (30mm) / B.D'), M('X06365', 'I.V. CATHETER / 24G / B.D'), M('X20212', '하이플러스 (채혈주사기 10CC + 알콜솜)'), M('X20211', '하이플러스 (채혈주사기 5CC + 알콜솜)'),
    M('X21388', 'MF SYRINGE II 10CC / 18G / 메디라인'), M('X21385', 'MF SYRINGE II 5CC / 18G / 메디라인'), M('X21391', 'MF SYRINGE II 20CC / 18G / 메디라인'),
    M('X20997', 'GENTLEFIX PRIMO+수액세트+Q-SYTE / 전규격 / ARROW'), M('X19179', '하이플러스 (ABGA SYRINGE 3CC + 알콜솜) / 유니메딕스'), M('X20044', '대변기 / PVC / 대명상사'), M('X20045', '소변기 / 인쇄(A형) / 대명상사'),
    A('SAKK058', '정밀지속점적주입-Infusion Pump를사용[1일당]'), A('SX0017', 'Suction Drainage & Tracheostomy Suction[1일당]'), A('SAE7230', 'Percutaneous Blood O2 Saturation Monitoring[1일당]'), A('SX0002', 'Bedside ECG Monitoring[1일당]'),
    M('X22456', 'INNOTAPE / 2.5 X 150cm / Zhejiang Longterm'), M('X21393', 'MF SYRINGE II 50CC / 18G / 메디라인'), M('X25237', 'SILILOCK / RT7-C1-2T / 씰리메드'), M('X25156', 'M-FIX FR(Suction cath) Latex-FR14 / 1PKG(10EA) / ZHEJIANG TOP-MEDICAL'),
    M('X21159', '인퓨그린플러스 F / 전규격 / 메디라인'), M('X00886', 'N FIX A (NASAL CANNULAR) / INTERSURGICAL'), M('X20125', 'GENTLEFIX PRIMO+수액세트+3WAY+Q-SYTE / 전규격 / ARROW'), M('X26610', 'PENKO SONO GEL / 20g / 펜탁스코리아', '초음파 젤리 대체'),
  ] },
  { name: '★ Dressing(fee+재료)', items: [
    A('SD301', 'Simple Dressing[1일당]'), A('SX0014A', 'Simple Dressing[1일당]-Head'), A('SX0014B', 'Simple Dressing[1일당]-Abdomen'), A('SX0014C', 'Simple Dressing[1일당]-Back'),
    A('SX0014D', 'Simple Dressing[1일당]-Upper extremity-Left'), A('SX0014E', 'Simple Dressing[1일당]-Upper extremity-Right'), A('SX0014F', 'Simple Dressing[1일당]-Lower extremity-Left'), A('SX0014G', 'Simple Dressing[1일당]-Lower extremity-Right'), A('HG2-1H', 'Perineal Region Care[1일당]'),
    M('X14515', 'MEDIFORM 5 / 10*10CM / GENEWEL'), M('X14516', 'MEDIFORM 5 / 10*20CM / GENEWEL'), M('X14517', 'MEDIFORM 5 / 20*20CM / GENEWEL'), M('X14519', 'MEDIFORM 5 / 35*50CM / GENEWEL'),
    M('X14520', 'MEDIFORM 2 / 10*10CM / GENEWEL'), M('X14521', 'MEDIFORM 2 / 5*20CM / GENEWEL'), M('X16182', 'MEPILEX / 10*10CM / MOLNLYCKE(스웨덴)'), M('X16184', 'MEPILEX / 15*15CM / MOLNLYCKE(스웨덴)'),
    M('X16185', 'MEPILEX / 20*20CM / MOLNLYCKE(스웨덴)'), M('X16186', 'MEPILEX LITE / 6*8.5CM / MOLNLYCKE(스웨덴)'), M('X16187', 'MEPILEX LITE / 10*10CM / MOLNLYCKE(스웨덴)'), M('X16188', 'MEPILEX LITE / 15*15CM / MOLNLYCKE(스웨덴)'), M('X16189', 'MEPILEX LITE / 20*50CM / MOLNLYCKE(스웨덴)'),
  ] },
  { name: '★ foley + nelaton', items: [
    A('SX0031', 'Foley Catheterization'), M('X13428', 'SINGLE SILICONE FOLEY CATHETER 2WAY 5ML / 20FR / YU-SHIN'), M('X13427', 'SINGLE SILICONE FOLEY CATHETER 2WAY 5ML / 18FR / YU-SHIN'), M('X13426', 'SINGLE SILICONE FOLEY CATHETER 2WAY 5ML / 16FR / YU-SHIN'), M('X13425', 'SINGLE SILICONE FOLEY CATHETER 2WAY 5ML / 14FR / YU-SHIN'),
    M('X00440', 'URINE BAG / U-2000-3 / 협성메디칼'), M('X14460', 'URINE METER / U-1700N / 협성메디칼'), M('X14505', 'SILICONE FOLEY CATHETERS-3WAY,5ML / 20FR / YU-SHIN'), M('X14504', 'SILICONE FOLEY CATHETERS-3WAY,5ML / 18FR / YU-SHIN'), M('X14503', 'SILICONE FOLEY CATHETERS-3WAY,5ML / 16FR / YU-SHIN'),
    A('HG2-1H', 'Perineal Region Care[1일당]'), A('SX0030', 'Nelaton Catheterization[1회당]'), M('X22467', 'FOLEY LOCK / 2Way / 씨리메드㈜'), M('X22468', 'FOLEY LOCK / 3Way / 씨리메드㈜'), M('X26591', 'DAYO SKIN COVER / 10G / DAYOMEDICAL'), M('X26592', 'DAYO SKIN COVER / 20G / DAYOMEDICAL'), M('X25878', '미디픽스NB (FOLEY CATHETER KIT) / 전규격 / 협성메디칼', '일회용 FOLEY SET'),
  ] },
  { name: '★ L-tube', items: [A('SX0049', 'L-Tube Insertion'), M('X16548', 'MULTIFIX / L-I(GT) / 유니메딕스'), M('X22774', 'ACE VAC PLUS / 1,500ML / 벡스팜제약㈜'), M('X23553', 'FIXBAND-N (NECK BAND) / 성인용 45~50cm / ㈜유신메디칼')] },
  { name: '★ Lumbar Puncture', items: [M('X16017', 'SPINAL NEEDLE / 18G / 태창'), A('SX0003', 'Lumbar puncture'), M('X23593', 'LEUKOMED T-PLUS / 8 X 10cm / BSN Medical'), A('ST001', 'Lumbar Puncture')] },
  { name: '★ Nebulizer', items: [
    A('HG4-1', 'Nebulizer Treatment[1일당]'), M('X23621', 'STERIL NEBULIZER KIT / 성인용/마스크용/2018103 / Jiangsu'), M('X23474', 'STERIL NEBULIZER KIT, MOUTHPIECE / 마우스용/2018104 / Jiangsu'),
    A('HBN0012', 'High-Frequency Chest Wall Oscillation[1일당]', 'vibrator'), M('X15004', 'NEBULIZER KIT / HUDRHS883U / MEDLINE'), M('X29094', 'NEBULIZER KIT & MASK(마우스피스형) / LB201320B / NING', 'SIEO54전용키트'), M('X29095', 'NEBULIZER KIT & MASK(성인마스크일체형) / LB20110420B / NING', 'SIEO54전용키트'),
  ] },
  { name: '★ T-tube', items: [
    M('X20080', 'SILICONE TRACHEOSTOMY TUBE / 6.5PR / 유신'), M('X20081', 'SILICONE TRACHEOSTOMY TUBE / 7.0PR / 유신'), M('X20082', 'SILICONE TRACHEOSTOMY TUBE / 7.5PR / 유신'), M('X20083', 'SILICONE TRACHEOSTOMY TUBE / 8.0PR / 유신'),
    M('X20691', 'MERA CLEAR C-S (SINGLE) / 6.0 / SENKO'), M('X20692', 'MERA CLEAR C-S (SINGLE) / 7.0 / SENKO'), M('X20693', 'MERA CLEAR C-S (SINGLE) / 7.5 / SENKO'), M('X20694', 'MERA CLEAR C-S (SINGLE) / 8.0 / SENKO'),
    M('X23553', 'FIXBAND-N (NECK BAND) / 성인용 45~50cm / ㈜유신메디칼'), M('X23411', 'TRACOE TWIST TUBE / 306-08 / TRACOE'), M('X23409', 'TRACOE TWIST TUBE / 306-06 / TRACOE'), M('X23410', 'TRACOE TWIST TUBE / 306-07 / TRACOE'),
  ] },
  { name: '*****T-tube 썩션에이드', items: [
    M('X28564', 'BLU SUCTIONAID T-TUBE (SOFT-SEAL CUFF) / 6.0mm / SMITHS'), M('X28565', 'BLU SUCTIONAID T-TUBE (SOFT-SEAL CUFF) / 7.0mm / SMITHS'), M('X28567', 'BLU SUCTIONAID T-TUBE (SOFT-SEAL CUFF) / 8.0mm / SMITHS'),
    M('X28568', 'BLU SUCTIONAID T-TUBE (SOFT-SEAL CUFF) / 8.5mm / SMITHS'), M('X28566', 'BLU SUCTIONAID T-TUBE (SOFT-SEAL CUFF) / 7.5mm / SMITHS'),
  ] },
  { name: '****T-tube PL 타입', items: [M('X01575', 'SILICONE TRACHEOSTOMY TUBE / NO. 6.0MM(PL) / 유신')] },
  { name: '**T-tube PR 타입', items: [M('X20080', 'SILICONE TRACHEOSTOMY TUBE / 6.5PR / 유신'), M('X20081', 'SILICONE TRACHEOSTOMY TUBE / 7.0PR / 유신'), M('X20082', 'SILICONE TRACHEOSTOMY TUBE / 7.5PR / 유신'), M('X20083', 'SILICONE TRACHEOSTOMY TUBE / 8.0PR / 유신')] },
  { name: '★SUCTION', items: [
    M('X25237', 'SILILOCK / RT7-C1-2T / 씰리메드'), M('X25156', 'M-FIX FR(Suction cath) Latex-FR14 / 1PKG(10EA) / ZHEJIANG TOP-MEDICAL'), M('X25155', 'M-FIX FR(Suction cath) Latex-FR12 / 1PKG(10EA) / ZHEJIANG TOP-MEDICAL'),
    M('X22490', 'AMBU SPUR II RESUSCITATOR, ADULT / 325012000 / Ambu'), A('HA59200', 'EndoTracheal irrigation[1일당]'), A('SX0017', 'Suction Drainage & Tracheostomy Suction[1일당]'), A('HG2-1E', 'Suction Drainage,Tracheostomy Suction[1일당]'),
  ] },
  { name: '★ 위재', items: [
    M('X06362', 'I.V. CATHETER / 18G (1.16in) / B.D'), M('X06363', 'I.V. CATHETER / 20G (30mm) / B.D'), M('X06364', 'I.V. CATHETER / 22G / B.D'), M('X06365', 'I.V. CATHETER / 24G / B.D'),
    M('X15567', 'NEW PLUS ROLL(IV-143) / 7CM*10CM / 우창엠.피'), M('X14515', 'MEDIFORM 5 / 10*10CM / GENEWEL'), M('X14516', 'MEDIFORM 5 / 10*20CM / GENEWEL'), M('X14012', 'DUODERM EXTRATHIN /187957 / 15*15CM / CONVATEC'),
    M('X19426', 'TAPERGUARD ENDOTRACHEAL TUBE CUFFED / 18765 / C...'), M('X19427', 'TAPERGUARD ENDOTRACHEAL TUBE CUFFED / 18770 / C...'), M('X19428', 'TAPERGUARD ENDOTRACHEAL TUBE CUFFED / 18775 / C...'), M('X19429', 'TAPERGUARD ENDOTRACHEAL TUBE CUFFED / 18780 / C...'),
    M('X02077', 'DISPOSABLE EKG PAD / ADULT / LEONHARD LANG'), M('X17159', '탄력붕대(MEDIMAX) 3" / 7.5CM*215CM / 국제실업'), M('X17160', '탄력붕대(MEDIMAX) 4" / 10CM*215CM / 국제실업'), M('X17161', '탄력붕대(MEDIMAX) 6" / 15CM*215CM / 국제실업'),
    M('X00440', 'URINE BAG / U-2000-3 / 협성메디칼'), M('X13426', 'SINGLE SILICONE FOLEY CATHETER 2WAY 5ML / 16FR / YU-SHIN'), M('X13427', 'SINGLE SILICONE FOLEY CATHETER 2WAY 5ML / 18FR / YU-SHIN'), M('X13428', 'SINGLE SILICONE FOLEY CATHETER 2WAY 5ML / 20FR / YU-SHIN'),
    M('X19179', '하이플러스 (ABGA SYRINGE 3CC + 알콜솜) / 유니메딕스'), M('X19387', 'INFO V.A.C CANISTER / 500ML / KCI'), M('X18156', 'V.A.C. GRANU FOAM SMALL / 10*7.5*3.3 / KCI MEDICAL'),
  ] },
  { name: '★ 처치료 입력', items: [A('SX0002', 'Bedside ECG Monitoring[1일당]'), A('SAE7230', 'Percutaneous Blood O2 Saturation Monitoring[1일당]'), A('HG2-1H', 'Perineal Region Care[1일당]'), A('SX0017', 'Suction Drainage & Tracheostomy Suction[1일당]'), A('HG4-1', 'Nebulizer Treatment[1일당]')] },
  { name: 'C-LINE', items: [M('X20997', 'GENTLEFIX PRIMO+수액세트+Q-SYTE / 전규격 / ARROW'), M('X20125', 'GENTLEFIX PRIMO+수액세트+3WAY+Q-SYTE / 전규격 / ARROW'), M('X22456', 'INNOTAPE / 2.5 X 150cm / Zhejiang Longterm')] },
  { name: 'CPR', items: [A('SX0002', 'Bedside ECG Monitoring[1일당]'), M('X22490', 'AMBU SPUR II RESUSCITATOR, ADULT / 325012000 / Ambu')] },
  { name: 'IV관련', items: [M('X06363', 'I.V. CATHETER / 20G (30mm) / B.D'), M('X06365', 'I.V. CATHETER / 24G / B.D'), M('X20997', 'GENTLEFIX PRIMO+수액세트+Q-SYTE / 전규격 / ARROW'), M('X21159', '인퓨그린플러스 F / 전규격 / 메디라인')] },
  { name: 'DVT CUFF + SCD', items: [
    M('X21969', 'SCD SLEEVE (종아리형) / Large / Covidien'), M('X21968', 'SCD SLEEVE (종아리형) / Medium / Covidien'), M('X21967', 'SCD SLEEVE (종아리형) / Small / Covidien'),
    M('X21966', 'SCD SLEEVE (허벅지형) / Large / Covidien'), M('X21965', 'SCD SLEEVE (허벅지형) / Medium / Covidien'), M('X21964', 'SCD SLEEVE (허벅지형) / Small / Covidien'), M('X21963', 'SCD SLEEVE (허벅지형) / X-Small / Covidien'),
    M('X17719', 'CUFF SLEEVE.THIGH / LARGE/ref.DS213 / 대성마리프'), M('X17718', 'CUFF SLEEVE.THIGH / MEDIUM / 대성마리프'), M('X17717', 'CUFF SLEEVE.THIGH / SMALL/ref.DS211 / 대성마리프'),
  ] },
  { name: '신체보호대', items: [M('X25718', 'PACIFIKO / GB1702.O1S / 코리아메드', '장갑형 신체보호대'), M('X23440', 'CARE ROLL PLUS / XXL / COREAMED', '손목 억제대'), M('X24194', 'CARE ROLL PLUS / PA.C.002 / COREAMED', '가슴보호대'), M('X21260', 'CARE ROLL PLUS / MEDIUM / COREAMED')] },
  { name: '수술', items: [M('X02073', 'I.V EXTENSION TUBE / 90CM / 한국백신'), M('X17571', 'GENTLEFIX PRIMO / I.V SET(EXENSION TUBE,3WAY) / 유니...'), M('X06362', 'I.V. CATHETER / 18G (1.16in) / B.D'), M('X06363', 'I.V. CATHETER / 20G (30mm) / B.D')] },
  { name: 'A-line', items: [M('X21259', 'CARE ROLL PLUS / LARGE / COREAMED'), M('X21629', 'AUTO TRANSDUCER / Single / 에이스메디칼', 'A-LINE KIT')] },
  { name: '[O2]', items: [
    A('SAE7230', 'Percutaneous Blood O2 Saturation Monitoring[1일당]'), M('X00886', 'N FIX A (NASAL CANNULAR) / INTERSURGICAL', 'Nasal cannula'), M('X16532', 'VENTURI MASK ADULT(성인용) / 1088 / HUDSON', 'Venturi Mask'),
    M('X13714', 'HUDSON O2 MASK W/BAG / ADULT1007 / HUDSON(미국)', 'Reservoir Mask'), M('X00003', 'AIR WAY / LARGE / INTERSURGICAL(영국)'), M('X00002', 'AIR WAY / MEDIUM / INTERSURGICAL(영국)'), M('X25618', 'EZ Plus Silicone Tape / OXIMAX / SOYEON MEDICAL', 'SPO2 sensor'),
    ...[['SX0174', 1], ['SX0070', 2], ['SX0062', 3], ['SX0182', 4], ['SX0190', 5], ['SX0198', 6], ['SX0206', 7], ['SX0214', 8], ['SX0222', 9], ['SX0230', 10], ['SX0238', 11], ['SX0246', 12], ['SX0254', 13], ['SX0262', 14], ['SX0078', 15]].map(([c, n]) => A(String(c), `Oxygen Inhalation (1일 : ${n}L/min)(Group)`)),
    M('X22490', 'AMBU SPUR II RESUSCITATOR, ADULT / 325012000 / Ambu', '처방내고 청구해야함'),
  ] },
  { name: '[주사]', items: [
    M('X06362', 'I.V. CATHETER / 18G (1.16in) / B.D'), M('X06363', 'I.V. CATHETER / 20G (30mm) / B.D'), M('X06364', 'I.V. CATHETER / 22G / B.D'), M('X06365', 'I.V. CATHETER / 24G / B.D'),
    M('X19507', 'SURGICAL TAPE YU KI BAN GS / IINCH / NITTO DENKO'), M('X22455', 'INNOTAPE / 2.5 X 75cm / Zhejiang Longterm'), M('X22456', 'INNOTAPE / 2.5 X 150cm / Zhejiang Longterm'), M('X16208', 'MULTIFIX B / 중 / 유니메딕스'),
    M('X17571', 'GENTLEFIX PRIMO / I.V SET(EXENSION TUBE,3WAY) / 유니...'), M('X20125', 'GENTLEFIX PRIMO+수액세트+3WAY+Q-SYTE / 전규격 / A...'), M('X20997', 'GENTLEFIX PRIMO+수액세트+Q-SYTE / 전규격 / ARROW'),
    M('X20217', 'GENTLEFIX PRIMO(+B/D+Q-SYTE+알콜솜) / 24G'), M('X20216', 'GENTLEFIX PRIMO(+B/D+Q-SYTE+알콜솜) / 22G'), M('X20215', 'GENTLEFIX PRIMO(+B/D+Q-SYTE+알콜솜) / 20G'), M('X20214', 'GENTLEFIX PRIMO(+B/D+Q-SYTE+알콜솜) / 18G'),
    M('X22594', 'INFU-GREEN PLUS / Y 형 / 메디라인액티브코리아'), M('X22593', 'INFU-GREEN PLUS / I 형 / 메디라인액티브코리아'), M('X21281', '인퓨그린플러스 R+F / 전규격 / 메디라인', 'control line'), M('X21159', '인퓨그린플러스 F / 전규격 / 메디라인', 'infusion pump'),
    M('X21917', 'INFU GREEN PLUS 0.2 FILTER / 전규격 / 메디라인', '생물학적 제제 주입시...'), M('X18002', 'NATURE SET / 전규격 / 메디라인넥티브코리아', '필터X'), M('X22871', 'NATURE SET (차광 0.2RF) / 전규격 / 메디라인', '필터O'), M('X21383', 'MF SYRINGE II 3CC / 18G / 메디라인'),
  ] },
];
