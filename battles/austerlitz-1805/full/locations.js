'use strict';
// 每单位 10 m，左上角 E620000 N5454000。B2 参考点取整到地图单位。
// 末列是地名出现的最小缩放值。山顶、堡门附近和村镇参考点不表示地物范围。
const sites = {
  ...Object.fromEntries(fullMap.places.map(([e,n,cn,en,kind='village'],i)=>{
    const [x,y]=fullMap.project(e,n);
    return [cn,[Math.round(x),Math.round(y),en,kind,i<9||['索科尔尼茨','奥耶兹德','科贝尔尼茨','克热诺维茨','布拉索维茨'].includes(cn)?0:.46]];
  })),
  '奥斯特里茨城':[1682,780,'Slavkov u Brna','town',1.6],
  '扎特恰尼':[660,1534,'Žatčany','village',.5],
  '伊日科维茨':[816,653,'Jiříkovice','village',.55],
  '特瓦罗日纳':[906,373,'Tvarožná','village',.62],
  '波多利':[538,393,'Podolí','village',.72],
  '贝德日霍维茨':[539,508,'Bedřichovice','village',1.05],
  '韦拉蒂采':[775,311,'Velatice','village',.95],
  '锡维采':[984,238,'Sivice','village',1],
  '波佐日采':[1043,169,'Pozořice','village',.65],
  '科瓦洛维采':[1251,219,'Kovalovice','village',.84],
  '舒米采':[1295,119,'Viničné Šumice','village',1],
  '莫克拉':[753,27,'Mokrá','village',1.05],
  '霍卢比采':[1208,523,'Holubice','village',.74],
  '韦莱绍维采':[1476,498,'Velešovice','village',.76],
  '涅姆恰尼':[1993,649,'Němčany','village',.85],
  '霍杰伊采':[1957,906,'Hodějice','village',.65],
  '瓦扎尼':[1547,1056,'Vážany nad Litavou','village',.76],
  '赫鲁什基':[1374,1057,'Hrušky','village',.9],
  '沙拉蒂采':[1161,1192,'Šaratice','village',.73],
  '兹比绍夫':[1171,1037,'Zbýšov','village',1.04],
  '霍斯捷拉德基':[1021,1192,'Hostěrádky','village',.9],
  '奥特尼采':[1248,1536,'Otnice','village',.72],
  '奥特马罗夫':[210,1402,'Otmarov','village',.92],
  '旧堤磨坊':[558,1557,'Na hrázi','mill',1.8] // 按两池间的旧堤下游侧推定
};

// 名称按线长占比定位。正负号指定优先放置的一侧。
const routeLabels=[
  ['roads','Olmütz',.513,'布尔诺 — 奥尔米茨大道',-1,.53],
  ['roads','Austerlitz',.36,'奥斯特里茨大道',-1,1.05],
  ['water','Zlatý potok',.266,'戈尔德巴赫溪',-1,.5],
  ['water','Litava',.705,'利 塔 瓦 河',1,.6],
  ['water','Litava',.247,'利 塔 瓦 河',1,1.18],
  ['water','Rakovec',.616,'拉科韦茨溪',1,.8],
  ['water','Říčka',.84,'里奇卡溪',1,1.14],
  ['water','Roketnice',.627,'罗凯特尼采溪',-1,.99],
  ['water','Pracký potok',.51,'普拉岑溪',-1,1.28],
  ['water','Zlatý potok',.515,'戈尔德巴赫溪',1,1.12],
  ['water','Zlatý potok',.369,'戈尔德巴赫溪',-1,3.4]
];
