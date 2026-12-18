import {Stage} from './plan'

/** The amber wake. Three chimes before the first gap establish the rhythm.
 * Keep a full roof free of opponents for the first drop and recall. */
export function firstEmber(){
  return new Stage(0)
    .roof(876).guide(0,'walk',530).guide(530,'jump',650)
    .chimes(498,4,66).chimes(804,5,59,59,78)
    .roof(590,114,24).chimes(202,3,73)
    .step(304,125,64).roof(1100,115,-25)
    .guide(-90,'place',555).guide(465,'draw',430).gate(894,480)
    .chimes(662,3,65)
    .roof(702,115,8).bell().guide(43,'bell',490)
    .step(212,135,60).step(215,109,62).roof(1060,146,-82)
    .guide(-155,'strike',900).foe(665).chimes(256,3,64)
    .roof(488,135,-80).chimes(146,4,60)
    .roof(1280,123,-56).bell().guide(80,'crane',868)
    .shelf(380,102,234).shelf(783,199,240).memory(910,258)
    .roof(1030,145,30).foe(436).gate(872,550)
    .step(245,120,65).step(276,136,-45)
    .roof(1120,117,42).bell().guide(180,'parry',734).foe(762)
    .line([462,130,-91],[268,148,-51,'cloth'],[545,124,43])
    .chimes(145,4,71)
    .roof(1355,151,60).bell().guide(178,'echo',920).gate(1191,565,926).foe(789)
    .step(298,130,58).step(275,133,32).step(201,158,-52)
    .roof(804,133,-46).foe(476).roof(980,134,38)
    .chimes(125,9,73).close()
}
