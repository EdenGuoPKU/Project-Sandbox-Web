'use strict';
OOB.add('allied',({source,record})=>{
  source('r1','布尔诺战役纪念展 · Austerlitz 1805–2025，第14页','https://zpravodaj.brno.cz/wp-content/uploads/2025/12/04-2025-austerlitz-1805%E2%80%932025-tabule.pdf#page=14','总量对照。法军约7.5万、俄军约7.4万、奥军约1.6万，与当地战役项目同一量级。');
  source('r2','Robert Goetz · Between Inspections and Corps, 1806–1810','https://www.napoleon-series.org/military-info/organization/c_rusorg10.html','开篇及注 vi。俄军编制变迁与战时临时指挥层级。');
  source('r3','CGSC 馆藏 · Austrian Order of Battle at Austerlitz, 2 December 1805','https://cgsc.contentdm.oclc.org/digital/api/collection/p15040coll6/id/6714/download','第1–4页。前三纵队同时标为师，中央两部与骑兵也称师。纵队序号和旅属与其他资料不同。');
  source('r4','Lombarès · Devant Austerlitz','https://www.austerlitz.org/download/lombares.pdf#page=22','检索 Vers 8 heures 及 Duroc。达武所部抵达、转向与预备队的先后。');
  source('r5','俄军炮兵档案摘译 · Report on the Losses of Russian Artillery Units','https://www.napoleon-series.org/military-info/battles/1805/Austerlitz/c_austerlitz.html','1842年汇查，Before the Battle 合计300门为俄方统计，与联军编组表口径不通用。');
  record('allied','兵力','12 月 2 日，各家估计','米勒综述约 7.32 万至 8.54 万人，另有当地战史项目的 9 万说。','a1 综述；a5；r1',{min:73200,max:85400});
  record('allied','兵力','俄军炮兵，战前栏','档案回查记军官196人、士兵8,769人。统计范围与各纵队表不同，不能加到全军约数上。','r5 Before the Battle；a1 炮兵讨论',{guns:300});
  record('fr','兵力','12 月 2 日，步骑简表','仅作步骑比例对照，重演版的编组经过合并，不能直接代替战时指挥关系。','f2 第3页',{inf:58903,cav:12325,men:71228,guns:149});
  record('f101','指挥','会战期间','圣伊莱尔负伤后仍在战场，未据此推定换将。','f9 伤员段',{person:'hilaire'});
});
// 展示建议与历史层级独立。候选彼此不包含，不生成坐标。
for(const [keys,reason] of [
  ['f108 f109 f106 f107 f101 f102 f103 f104 f105 beaumont_dragoons f_cav_walther f113 f_cav_hautpoul f_cav_kellermann','有独立师级指挥和战役编制依据，具体出现时间另核。'],
  ['fr_grenadiers_reserve','多旅预备力量，按一个整体追踪。'],
  ['f110 f111 c113 c114','近卫步骑分组及作战作用有别，可分开追踪。'],
  ['allied_vanguard_kienmayer c01 c02 c03 c06','战史按指挥官及整体行动记述，下辖数旅，保留原称。'],
  ['col4_ru col4_at','第四纵队俄奥两部有不同抵达顺序及指挥关系。'],
  ['allied_col5_austrian allied_col5_russian','第五纵队两国骑兵分组各有指挥官和下属旅。']
]) for(const id of keys.split(' ')) Object.assign(OOB.units.get(id),{candidate:true,reason});
for(const id of ['f_iv_margaron','f_v_treilhard','f112','park','iv_art','guard_art','allied_col4_vanguard','allied_guard_artillery']){
  Object.assign(OOB.units.get(id),{exception:true,reason:'未找到可直接对应的上级队列。保留编制，待部署阶段结合行动证据取舍。'});
}
OOB.mapRole=id=>OOB.path(id).find(u=>u.candidate);
OOB.summary=side=>{
  const rows=[...OOB.units.values()].filter(u=>u.side===side);
  const exceptions=rows.filter(u=>u.exception);
  const numbered=exceptions.filter(u=>u.men!=null);
  return {queues:rows.filter(u=>u.candidate),exceptions,known:numbered.length?numbered.reduce((n,u)=>n+u.men,0):null};
};
OOB.issues=[
  ['展示尺度','战史能否追踪行动、主官与下属编组能否核实，是选取队列的依据。前三纵队在 r3 同时称作师，采用 a2 的纵队名，保留同一身份。俄军制度背景见 r2。'],
  ['双方规模','采用 r1 与 f4、a5 的战役日概数。联军八项相加 89,500，约 9 万是较高估计。a1 另列 73,200 至 85,400。法军 f2 步骑简表 71,228，约 149 门炮。各表不可相加或按比例倒推旅人数。'],
  ['何时到场','战役日规模包含陆续到场者以及在场预备队。r4 的约 8 时是行军方向改变的时间。无法从全日人数得出 09:00 在场、投入或未投入人数。'],
  ['预备队与重名','f9 证实欧迪诺掷弹兵在场，f1 对参战有不同表述。瓦尔特师的六个团同时见于 f1 的 Wathier 条和 f10 的 Walther 传记，按同一个师计。'],
  ['炮兵口径','a1 的联军表、a5 的纵队概数及 r5 的俄军战前炮兵记录各有口径。f1 末页把炮兵连配置追溯到 9 月 27 日，不能当成会战日实到名册。']
];
