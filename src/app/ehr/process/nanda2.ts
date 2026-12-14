// NANDA 분류체계Ⅱ(2007) 간호진단 목록. 영역, 과, 진단명(국문, 영문). 원문의 중복 표기는 한 번만 담았다.
export const NANDA2: { no: number; d: string; c: string[]; i: [string, string][] }[] = [
 {
  "no": 1,
  "d": "건강증진",
  "c": [
   "건강지각",
   "건강관리"
  ],
  "i": [
   [
    "건강추구 행위(구체적으로)",
    "Health-seeking behaviors (specify)"
   ],
   [
    "비효율적 가정관리",
    "Impaired home maintenance"
   ],
   [
    "치료요법의 비효율적 이행: 지역사회",
    "Ineffective community therapeutic regimen management"
   ],
   [
    "치료요법의 비효율적 이행: 가족",
    "Ineffective family therapeutic regimen management"
   ],
   [
    "건강유지 능력변화",
    "Ineffective health maintenance"
   ],
   [
    "치료요법의 비효율적 이행",
    "Ineffective therapeutic regimen management"
   ],
   [
    "치료요법의 효율적 이행",
    "Effective therapeutic regimen management"
   ],
   [
    "치료요법의 이행 향상 가능성",
    "Readiness for enhanced therapeutic regimen management"
   ],
   [
    "영양 향상 가능성",
    "Readiness for enhanced nutrition"
   ],
   [
    "면역상태 향상 가능성",
    "Readiness for enhanced immunization status"
   ]
  ]
 },
 {
  "no": 2,
  "d": "영양",
  "c": [
   "섭취",
   "소화",
   "흡수",
   "대사",
   "수화작용"
  ],
  "i": [
   [
    "비효율적 수유",
    "Ineffective infant feeding pattern"
   ],
   [
    "연하장애",
    "Impaired swallowing"
   ],
   [
    "영양불균형: 영양부족",
    "Imbalanced nutrition: Less than body requirements"
   ],
   [
    "영양불균형: 영양과다",
    "Imbalanced nutrition: More than body requirements"
   ],
   [
    "영양과다 위험성",
    "Risk for imbalanced nutrition: More than body"
   ],
   [
    "간 기능장애 위험성",
    "Risk for impaired liver function"
   ],
   [
    "불안정한 혈당치 위험성",
    "Risk for unstable blood glucose level"
   ],
   [
    "체액부족",
    "Deficient fluid volume"
   ],
   [
    "체액부족 위험성",
    "Risk for deficient fluid volume"
   ],
   [
    "체액불균형 위험성",
    "Risk for imbalanced fluid volume"
   ],
   [
    "체액과다",
    "Excess fluid volume"
   ],
   [
    "체액균형 향상 가능성",
    "Readiness for enhanced fluid balance"
   ],
   [
    "배뇨장애",
    "Impaired urinary elimination"
   ]
  ]
 },
 {
  "no": 3,
  "d": "배설",
  "c": [
   "배뇨기능",
   "위장관기능",
   "피부",
   "호흡기능"
  ],
  "i": [
   [
    "소변정체",
    "Urinary retention"
   ],
   [
    "전 요실금",
    "Total urinary incontinence"
   ],
   [
    "기능적 요실금",
    "Functional urinary incontinence"
   ],
   [
    "복압성 요실금",
    "Stress urinary incontinence"
   ],
   [
    "긴박성 요실금",
    "Urge urinary incontinence"
   ],
   [
    "신경인성 요실금",
    "Reflex urinary incontinence"
   ],
   [
    "긴박성 요실금 위험성",
    "Risk for urge urinary incontinence"
   ],
   [
    "요배설 향상 가능성",
    "Readiness for enhanced urinary elimination"
   ],
   [
    "축뇨성 요실금",
    "Overflow urinary incontinence"
   ],
   [
    "변실금",
    "Bowel incontinence"
   ],
   [
    "변비",
    "Constipation"
   ],
   [
    "설사",
    "Diarrhea"
   ],
   [
    "상상변비",
    "Perceived constipation"
   ],
   [
    "변비 위험성",
    "Risk for constipation"
   ],
   [
    "가스교환장애",
    "Impaired gas exchange"
   ],
   [
    "불면증",
    "Insomnia"
   ]
  ]
 },
 {
  "no": 4,
  "d": "활동/휴식",
  "c": [
   "수면/휴식",
   "활동/운동",
   "에너지 균형",
   "심혈관/호흡 반응",
   "자가간호"
  ],
  "i": [
   [
    "수면 박탈",
    "Sleep deprivation"
   ],
   [
    "수면 향상 가능성",
    "Readiness for enhanced sleep"
   ],
   [
    "비사용 증후군 위험성",
    "Risk for disuse syndrome"
   ],
   [
    "침상 체위이동 장애",
    "Impaired bed mobility"
   ],
   [
    "운동 장애",
    "Impaired physical ability"
   ],
   [
    "이동 능력 장애",
    "impaired transfer ability"
   ],
   [
    "보행 장애",
    "Impaired walking"
   ],
   [
    "휠체어 사용 장애",
    "Impaired wheelchair mobility"
   ],
   [
    "여가활동부족",
    "Deficient diversional activity"
   ],
   [
    "수술 후 회복지연",
    "Delayed surgical recovery"
   ],
   [
    "비활동적 생활양식",
    "Sedentary lifestyle"
   ],
   [
    "에너지 교류장애",
    "Disturbed energy field"
   ],
   [
    "피로",
    "Fatigue"
   ],
   [
    "활동의 지속성 장애",
    "Activity intolerance"
   ],
   [
    "심박출량 감소",
    "Decreased cardiac output"
   ],
   [
    "호흡기제거에 대한 부적응",
    "Dysfunctional ventilatory weaning response"
   ],
   [
    "호흡기능장애",
    "Impaired spontaneous ventilation"
   ],
   [
    "비효율적 호흡양상",
    "Ineffective breathing pattern"
   ],
   [
    "조직관류 장애(특정영역: 신장, 뇌, 심폐, 위장관, 말초)",
    "Ineffective tissue perfusion (specify type)"
   ],
   [
    "활동의 지속성 장애 위험성",
    "Risk for activity intolerance"
   ],
   [
    "자가간호 결핍: 옷입기/치장하기",
    "Dressing/grooming self-care deficit"
   ],
   [
    "자가간호결핍: 목욕/위생",
    "Bathing/hygiene self-care deficit"
   ],
   [
    "자가간호결핍: 식사하기",
    "Feeding self-care deficit"
   ],
   [
    "자가간호결핍: 화장실 이용",
    "Toileting self-care deficit"
   ],
   [
    "자가간호결핍: 가능성",
    "Readiness for enhanced self-care"
   ]
  ]
 },
 {
  "no": 5,
  "d": "지각/인지",
  "c": [
   "집중",
   "지남력",
   "감각/지각",
   "인지",
   "의사소통"
  ],
  "i": [
   [
    "편측성 지각장애",
    "Unilateral neglect"
   ],
   [
    "환경인지 장애 증후군",
    "Impaired environmental interpretation syndrome"
   ],
   [
    "배회",
    "Wandering"
   ],
   [
    "감각지각 장애(구체적으로: 시각, 청각, 운동감각, 미각, 촉각, 후각)",
    "Disturbed sensory perception (specify)"
   ],
   [
    "급성혼동",
    "Acute confusion"
   ],
   [
    "만성혼동",
    "chronic confusion"
   ],
   [
    "지식부족(구체적으로)[Deficient knowledge",
    "specify"
   ],
   [
    "사고과정 장애",
    "Disturbed thought processes"
   ],
   [
    "기억 장애",
    "Impaired memory"
   ],
   [
    "지식 향상 가능성[",
    "Readiness for enhanced knowledge (specify)]"
   ],
   [
    "의사결정 향상 가능성",
    "Readiness for enhanced decision making"
   ],
   [
    "급성혼동 위험성",
    "Risk acute confusion"
   ],
   [
    "언어소통 장애",
    "Impaired verbal communication"
   ],
   [
    "의사소통 향상 가능성",
    "Readiness for enhanced communication"
   ]
  ]
 },
 {
  "no": 6,
  "d": "자아인식",
  "c": [
   "자아개념",
   "자긍심",
   "신체상"
  ],
  "i": [
   [
    "자아정체성 장애",
    "Disturbed personal identity"
   ],
   [
    "절망감",
    "Hopelessness"
   ],
   [
    "무력감",
    "Powerlessness"
   ],
   [
    "외로움 위험성",
    "Risk for loneliness"
   ],
   [
    "무력감 위험성",
    "Risk for powerlessness"
   ],
   [
    "자아개념 향상 가능성",
    "Readiness for enhanced self-concept"
   ],
   [
    "힘의 향상 가능성",
    "Readiness for enhanced power"
   ],
   [
    "인간 존엄성 손상 위험성",
    "Risk for compromised human dignity"
   ],
   [
    "희망 향상 가능성",
    "Readiness for enhanced hope"
   ],
   [
    "만성적 자긍심 저하",
    "Chronic low self-esteem"
   ],
   [
    "상황적 자긍심저하 위험성",
    "Risk for situational low self-esteem"
   ],
   [
    "상황적 자긍심저하",
    "Situational low self-esteem"
   ],
   [
    "신체상 장애",
    "Disturbed body image"
   ]
  ]
 },
 {
  "no": 7,
  "d": "역할관계",
  "c": [
   "돌봄역할",
   "가족관계",
   "역할수행"
  ],
  "i": [
   [
    "돌봄 제공자 역할 부담감",
    "Caregiver role strain"
   ],
   [
    "돌봄 제공자 역할 부담감의 위험성",
    "Risk for caregiver role strain"
   ],
   [
    "부모 역할 장애",
    "Impaired parenting"
   ],
   [
    "부모 역할 장애 위험성",
    "Risk for impaired parenting"
   ],
   [
    "부모역할 향상 가능성",
    "Readiness family processes"
   ],
   [
    "가족과정 중단",
    "Interrupted family processes"
   ],
   [
    "가족과정 향상 가능성",
    "Readiness for enhanced family processes"
   ],
   [
    "가족과정 기능 장애: 알코올중독",
    "Dysfunction family processes: alcoholism"
   ],
   [
    "부모/영아/아동 애착 장애 위험성",
    "Risk for impaired parent/infant/child attachment"
   ],
   [
    "사회적 상호작용 장애",
    "Impaired social interaction"
   ],
   [
    "비효율적 모유수유",
    "Ineffective breast feeding"
   ],
   [
    "역할수행 장애",
    "Ineffective role performance"
   ],
   [
    "모유수유 장애",
    "Interrupted breast feeding"
   ],
   [
    "효율적 모유수유",
    "Effective breast feeding"
   ],
   [
    "부모역할 갈등",
    "Parental role conflict"
   ]
  ]
 },
 {
  "no": 8,
  "d": "성",
  "c": [
   "성 정체감",
   "성 기능",
   "생식"
  ],
  "i": [
   [
    "성문제 호소",
    "Ineffective sexuality patterns"
   ],
   [
    "성기능 장애",
    "Sexual dysfunction"
   ],
   [
    "환경변화 스트레스 증후군",
    "Relocation stress syndrome"
   ],
   [
    "환경변화 스트레스 증후군 위험성",
    "Risk for relocation stress syndrome"
   ],
   [
    "강간상해 증후군",
    "Rape-trauma syndrome"
   ],
   [
    "강간상해 증후군: 복합반응",
    "Rape-trauma syndrome: Compound reaction"
   ],
   [
    "강간상해 증후군: 침묵반응",
    "Rape-trauma syndrome: Silent reaction"
   ],
   [
    "외상 후 증후군",
    "Post- trauma syndrome"
   ],
   [
    "외상 후 증후군 위험성",
    "Risk for post-trauma syndrome"
   ],
   [
    "두려움",
    "Fear"
   ],
   [
    "불안",
    "Anxiety"
   ],
   [
    "죽음불안",
    "Death anxiety"
   ]
  ]
 },
 {
  "no": 9,
  "d": "대응/스트레스 내성",
  "c": [
   "외상 후 반응",
   "대응반응",
   "신경행동 스트레스"
  ],
  "i": [
   [
    "만성 비탄",
    "Chronic sorrow"
   ],
   [
    "부정반응",
    "Ineffective denial"
   ],
   [
    "슬픔",
    "Grieving"
   ],
   [
    "복합적 슬픔",
    "Complicated grieving"
   ],
   [
    "가족대응 불능",
    "Disabled family coping"
   ],
   [
    "지역사회의 비효율적 대응",
    "Ineffective community coping"
   ],
   [
    "가족의 비효율적 대응",
    "Compromised family coping"
   ],
   [
    "방어적 대응",
    "Defensive coping"
   ],
   [
    "비효율적 대응",
    "Ineffective coping"
   ],
   [
    "대응 향상 가능성(개인)[Readiness for enhanced coping",
    "individual"
   ],
   [
    "가족 대응의 향상 가능성",
    "Readiness for enhanced family coping"
   ],
   [
    "지역사회 대응의 향상 가능성",
    "Readiness for enhanced community coping"
   ],
   [
    "복합적 슬픔 위험성",
    "Risk for complicated grieving"
   ],
   [
    "과잉 스트레스",
    "Stress overload"
   ],
   [
    "모험적 건강행위",
    "Risk-prone health behavior"
   ],
   [
    "자율신경 반사 장애",
    "Autonomic dysreflexia"
   ],
   [
    "자율신경 반사 장애 위험성",
    "Risk for autonomic dysreflexia"
   ],
   [
    "영아의 비조직적 행위",
    "Disorganized infant behavior"
   ],
   [
    "영아의 비조직적 행위 위험성",
    "Risk for disorganized infant behavior"
   ],
   [
    "두개 내압 조절력 감소",
    "Decreased intracranial adaptive capacity"
   ],
   [
    "영아의 조직적 행위 향상 가능성",
    "Readiness for enhanced organized infant behavior"
   ]
  ]
 },
 {
  "no": 10,
  "d": "삶의 원리",
  "c": [
   "가치",
   "신념",
   "가치/신념/행동 일치성"
  ],
  "i": [
   [
    "희망 증진 가능성",
    "Readiness for enhanced hope"
   ],
   [
    "영적 안녕증진 가능성",
    "Readiness for enhanced spiritual well-being"
   ],
   [
    "의사결정갈등(구체적으로)[Decisional conflict",
    "specity"
   ],
   [
    "영적 고뇌",
    "Spiritual distress"
   ],
   [
    "영적 고뇌 위험성",
    "Risk for Spiritual distress"
   ],
   [
    "불이행(구체적으로)[Noncompliance",
    "specify"
   ],
   [
    "신앙심 손상의 위험성",
    "Risk for impaired religiosity"
   ],
   [
    "손상된 신앙심",
    "Impaired religiosity"
   ],
   [
    "신앙심 향상 가능성",
    "Readiness for enhanced religiosity"
   ],
   [
    "도덕적 고뇌",
    "Moral distress"
   ],
   [
    "의사결정 향상 가능성",
    "Readiness for enhanced decision making"
   ],
   [
    "감염 위험성",
    "Risk for infection"
   ],
   [
    "면역상태 향상 가능성",
    "Readiness for enhanced immunization status"
   ]
  ]
 },
 {
  "no": 11,
  "d": "안전/보호",
  "c": [
   "감염",
   "신체적 손상",
   "폭력",
   "환경적 위험",
   "방어과정",
   "체온조절"
  ],
  "i": [
   [
    "치아상태 불량",
    "Impaired dentition"
   ],
   [
    "피부 손상",
    "Impaired skin integrity"
   ],
   [
    "조직 손상",
    "Impaired tissue integrity"
   ],
   [
    "구강점막 손상",
    "Impaired oral mucous membrane"
   ],
   [
    "기도개방 유지불능",
    "Ineffective airway clearance"
   ],
   [
    "방어능력 저하",
    "Ineffective protection"
   ],
   [
    "기도흡인 위험성",
    "Risk for aspiration"
   ],
   [
    "낙상 위험성",
    "Risk for falls"
   ],
   [
    "피부손상 위험성",
    "Risk for impaired skin integrity"
   ],
   [
    "신체손상 위험성",
    "Risk for injury"
   ],
   [
    "수술 중 체위 관련 손상 위험성",
    "Risk for perioperative-positioning dysfunction"
   ],
   [
    "말초신경혈관기능 장애 위험성",
    "Risk for peripheral neurovascular dysfunction"
   ],
   [
    "질식 위험성",
    "Risk for suffocation"
   ],
   [
    "외상 위험성",
    "Risk for trauma"
   ],
   [
    "영아 돌연사 징후군 위험성",
    "Risk for sudden infant death syndrome"
   ],
   [
    "타인지향 폭력 위험성",
    "Risk for other-directed violence"
   ],
   [
    "자해 위험성",
    "Risk for self-mutilation"
   ],
   [
    "자해",
    "self-mutilation"
   ],
   [
    "본인지향 폭력 위험성",
    "Risk for self-directed violence"
   ],
   [
    "자살 위험성",
    "Risk for suicide"
   ],
   [
    "중독 위험성",
    "Risk for poisoning"
   ],
   [
    "오염 위험성",
    "Risk for contamination"
   ],
   [
    "오염",
    "Contamination"
   ],
   [
    "라텍스알러지 반응",
    "Latex allergy response"
   ],
   [
    "라텍스알러지 반응 위험성",
    "Risk for latex allergy response"
   ],
   [
    "면역상태 향상 가능성",
    "Readiness for enhanced immunization status"
   ],
   [
    "체온유지능력 저하 위험성",
    "Risk for imbalanced body temperature"
   ],
   [
    "비정상적 체온변화",
    "Ineffective thermoregulation"
   ],
   [
    "고체온",
    "Hyperthermia"
   ],
   [
    "저체온",
    "Hypothermia"
   ]
  ]
 },
 {
  "no": 12,
  "d": "안위",
  "c": [
   "신체적 안위",
   "환경적 안위",
   "사회적 안위"
  ],
  "i": [
   [
    "급성 통증",
    "Acute pain"
   ],
   [
    "만성 통증",
    "Chronic pain"
   ],
   [
    "오심",
    "Nausea"
   ],
   [
    "안위 향상 가능성",
    "Readiness for enhanced comfort"
   ],
   [
    "사회적 고립",
    "Social isolation"
   ]
  ]
 },
 {
  "no": 13,
  "d": "성장/발달",
  "c": [
   "성장",
   "발달"
  ],
  "i": [
   [
    "불균형적 성장 위험성",
    "Risk for disproportionate growth"
   ],
   [
    "치유가능성 부족",
    "Adult failure to thrive"
   ],
   [
    "성장발달 지연",
    "Delayed growth and development"
   ],
   [
    "발달지체 위험성",
    "Risk for delayed development"
   ]
  ]
 }
];
