'use strict';

// 仅描述一幅战场截面。名称、隶属、指挥官和人数由消费者按 id 读取 C1。
const AusterlitzMorning = (() => {
  const sources = {
    wp: ['西点军校战史地图集 · 第 23 图，09:00', 'https://commons.wikimedia.org/wiki/File:Battle_of_Austerlitz_-_Situation_at_0900,_2_December_1805.png'],
    cz: ['Austerlitz.org · Průběh bitvy u Slavkova，布阵与 09:30 图', 'https://www.austerlitz.org/cz/prubeh-bitvy/'],
    trail: ['Austerlitz.org · 战场历史步道，PS4–PS12', 'https://www.austerlitz.org/en/history-trail-of-the-austerlitz-battlefield-list-of-locations/'],
    ns: ['捷克拿破仑学会 · Bitva u Slavkova，晨间战况', 'https://www.napoleonska-spolecnost.cz/historie/bitva-u-slavkova'],
    gc: ['Great Campaigns · 1805，Tellnitz 与 Sokolnitz', 'https://upload.wikimedia.org/wikipedia/commons/1/1e/Great_campaigns%3B_a_succinct_account_of_the_principal_military_operations_which_have_taken_place_in_Europe_from_1796_to_1870_%28IA_greatcampaignssu00adam%29.pdf#page=126']
  };
  // heading 从东向南顺时针。badge 是全图唯一的简称，按上级和本级排列，兵种及隶属另查编制。
  function mark(id, x, y, heading, badge, status, place, note, refs, presence = '在场') {
    return { id, x, y, heading, badge, status, place, note, refs: refs.split(' '), presence };
  }
  const units = [
    mark('f104', 946, 404, 5, '5军3师', '推进', '桑通山东侧',
      '拉纳左翼沿大道北侧向东展开，左端依托桑通山。', 'wp f9 a4'),
    mark('f105', 965, 478, 4, '5军1师', '推进', '奥尔米茨大道南侧',
      '在苏歇师以南，与缪拉骑兵相接。采用会战日第五军指挥关系。', 'wp f9 a4'),
    mark('c06', 1150, 440, 174, '右翼先遣队', '推进', '旧驿站以西的大道',
      '由旧驿站向桑通山方向前出。一个标记概括右翼步骑主力，侧出的部队未另列。', 'wp a4 cz'),
    mark('f_cav_kellermann', 984, 566, 3, '1轻骑师', '接敌', '布拉索维茨西北',
      '缪拉骑兵前列，与里沃师前出部队相邻。', 'f9 a4 trail'),
    mark('f_cav_walther', 852, 535, 0, '2龙骑师', '展开', '伊日科维茨北侧',
      '与博蒙部同在缪拉的龙骑兵梯队。两师南北次序为推定。', 'f9 wp a4'),
    mark('beaumont_dragoons', 829, 604, 355, '3龙骑师', '展开', '伊日科维茨村北',
      '以师名识别。C1 另存布瓦耶代指挥一说。', 'f9 cz f11'),
    mark('f113', 717, 459, 5, '1重骑师', '预备', '茹兰山东北，大道附近',
      '缪拉后列，尚未按随后交战的位置前移。两重骑兵师间的相对次序为推定。', 'f9 cz'),
    mark('f_cav_hautpoul', 714, 558, 0, '2重骑师', '预备', '茹兰山东南',
      '与南苏蒂同属后列，位置取骑兵集结区西侧。', 'f9 cz'),
    mark('allied_col5_russian', 1092, 536, 186, '5纵俄骑兵', '展开', '霍卢比采西侧',
      '以先向巴格拉季昂左翼靠拢的乌瓦罗夫一部为锚点。俄骑另有分遣，不代表全群集结。', 'a4 wp a2', '部分前出'),
    mark('allied_col5_austrian', 1235, 609, 208, '5纵奥骑兵', '转进', '布拉索维茨东北',
      '第五纵队受南下步兵阻滞，取绕行后靠向北翼的阶段。国别分群的距离为推定。', 'a4 ns cz', '陆续展开'),
    mark('f108', 929, 674, 355, '1军1师', '接敌', '布拉索维茨以西',
      '第一军左翼，经伊日科维茨渡口向东。前锋已接近俄近卫前哨。', 'wp a4 f9'),
    mark('f109', 904, 750, 10, '1军2师', '推进', '伊日科维茨东南',
      '第一军右翼在里沃以南，衔接旺达姆方向。', 'wp a4 f9'),
    mark('c113', 1098, 682, 183, '俄近卫步兵', '接敌', '布拉索维茨东缘',
      '轻步兵先入村，主队自东靠拢。仍按近卫编制查询。', 'wp a4 ns', '部分前出'),
    mark('c114', 1252, 747, 199, '俄近卫骑兵', '开进', '克热诺维茨西北',
      '随近卫军从奥斯特里茨方向西进，取步兵后方的行进区域。未提前画到高地。', 'a4 wp ns', '途中'),
    mark('f102', 898, 854, 31, '4军2师', '推进', '蓬托维茨以东',
      '苏尔特左路向旧葡萄园一带推进。瓦雷旅协同行动，原隶属仍见圣伊莱尔师。', 'wp f9 f3 a4'),
    mark('f101', 838, 992, 30, '4军1师', '接敌', '普拉岑村西南坡',
      '师左侧在村边接触，主力向村南高地推进。此刻尚未完整占据山脊。', 'wp a4 f3'),
    mark('col4_ru', 948, 935, 157, '4纵俄步兵', '展开', '普拉岑村东北',
      '俄军在第四纵队前部。莫纳赫京混合先头已到村口与小桥，此处标俄军主队。', 'a4 wp f3'),
    mark('col4_at', 1046, 1023, 183, '4纵奥步兵', '展开', '普拉岑村东南高地',
      '由克热诺维茨方向跟进，取俄军后侧向南部高地转向的阶段。', 'a4 wp cz'),
    mark('f110', 549, 684, 9, '法近卫步兵', '预备', '施拉帕尼茨西南',
      '近卫步兵留在中央后方，与掷弹兵构成预备队。', 'cz f9 a4'),
    mark('f111', 496, 591, 7, '法近卫骑兵', '预备', '施拉帕尼茨西北',
      '按近卫集结区推定骑兵所在，后续拉普率部反击属于较晚阶段。', 'cz wp f9'),
    mark('fr_grenadiers_reserve', 558, 814, 12, '掷弹兵预备队', '预备', '施拉帕尼茨至科贝尔尼茨之间',
      '按预备队主体设点。杜罗克所部可能另有调动，未将其单独前置。', 'a4 f9 r4'),
    mark('f103', 549, 1197, 10, '4军3师', '防守', '索科尔尼茨堡西侧',
      '以村堡守军代表分散防线。南至特尔尼茨另有守军，不能将整师理解为集中在堡旁。', 'f9 wp a4 trail', '分散在场'),
    mark('c03', 719, 1146, 162, '左翼3纵队', '推进', '普拉岑至索科尔尼茨堡之间',
      '先头下坡趋向城堡，后尾尚近高地。取行进中段，未画成全纵已经渡溪。', 'a4 gc wp', '陆续展开'),
    mark('c02', 632, 1254, 183, '左翼2纵队', '接敌', '索科尔尼茨村东',
      '兰热龙从东面接近村庄。取村落争夺开始、尚未稳定控制西岸的阶段。', 'gc a4 wp'),
    mark('f106', 478, 1364, 354, '3军2师', '增援', '特尔尼茨西口',
      '标先到步兵。后续各部仍在赶来或转向索科尔尼茨。', 'r4 a4 trail wp', '分批到场'),
    mark('f107', 373, 1416, 337, '3军4龙骑师', '增援', '特尔尼茨西南通路',
      '仅表示南翼已出现的龙骑兵。先遣团先行，无法逐部恢复到达次序。', 'r4 f9 trail', '分批到场'),
    mark('allied_vanguard_kienmayer', 574, 1395, 191, '左翼先遣队', '接敌', '特尔尼茨东南口',
      '奥军前卫为主，混编俄方部队。标村口争夺区，未把后续骑兵全部放到西岸。', 'a4 f5 gc'),
    mark('c01', 715, 1344, 169, '左翼1纵队', '增援', '奥耶兹德至特尔尼茨之间',
      '从奥耶兹德方向支援基恩迈尔，先头已进入村庄争夺，后队仍在村东。', 'a4 gc wp', '部分前出')
  ];
  // 同一区域内的同行者共用一个锚点。人物坐标不继承部队坐标。
  const leaders = [
    { id:'napoleon', x:667, y:510, place:'茹兰山', note:'晨间指挥所。向高地转移发生在此后。', refs:['cz','trail'] },
    { id:'kutuzov', with:['allied_alexander'], x:1002, y:908, place:'普拉岑村东北，第四纵队前部', note:'与亚历山大一世同在第四纵队前部。以两人所在区域共用一处标记。', refs:['a4','cz'] },
    { id:'bagration', x:1218, y:424, place:'旧驿站以西', note:'随右翼向西推进。具体位置按右翼行进方向推定。', refs:['a4','wp'] },
    { id:'davout', x:407, y:1333, place:'特尔尼茨西侧', note:'按转援特尔尼茨的行程推定，代表抵达南翼时的活动区域。', refs:['r4','trail'] },
    { id:'allied_buxhowden', x:759, y:1388, place:'特尔尼茨以东', note:'随第一纵队从奥耶兹德方向抵达，等待第二纵队进展。', refs:['a4','gc'] }
  ];
  // context 仅用于检索关联，不能当 parent，也不能据此加总兵力。
  const unplaced = [
    ['f_iv_margaron','f103','南翼有联络记录，马尔加龙旅的具体分布与配属有异文。','r4 f1 f2'],
    ['f_v_treilhard','f104','留在第五军查询，缺少可单列的本时刻行迹。','f1'],
    ['f112','f_cav_kellermann','米约旅保留原隶属，未落实九时独立位置。','f1'],
    ['iv_art','f101','第四军直属力量，无法落实独立位置。','f3'],
    ['guard_art','f110','随预备队，未区分各阵位。','f9'],
    ['park',null,'器材与预备力量没有统一可考的队列位置。','f1'],
    ['allied_col4_vanguard','col4_ru','已在普拉岑村、村前小桥一线接敌，单独行动见俄军主队说明，仍直属第四纵队。','a4'],
    ['allied_guard_artillery','c113','近卫直属力量，随军查询。','a6']
  ].map(([id, context, note, refs]) => ({id, context, note, refs:refs.split(' ')}));
  return { date:'1805-12-02', localTime:'09:00', approximate:true, map:'austerlitz-1805/full',
    units, leaders, unplaced, sources, excludedEvents: [{unit:'f03', type:'未抵达', subject:'古丹师'}] };
})();
if (typeof module !== 'undefined') module.exports = AusterlitzMorning;
