'use strict';
// Projected metres E,N / ETRS89 TM33N. Locations are reference points, see extent.md.
const fullMap = {
  west:620000, north:5454000, nx:1000, ny:900, metersPerUnit:10,
  width:2000, height:1800,
  home:{x:969, y:912, width:1680, height:1260},
  project(e,n){return [(e-this.west)/this.metersPerUnit,(this.north-n)/this.metersPerUnit]},
  places:[
    [628528,5449915,'桑通山','Santon','hill'],
    [626668,5448897,'茹兰山','Žuráň','hill'],
    [628608,5443188,'普拉岑高地','Pratecký kopec','hill'],
    [636656,5446360,'奥斯特里茨','Austerlitz','castle'],
    [625959,5442142,'索科尔尼茨堡','Schloss Sokolnitz','castle'],
    [625423,5440227,'特尔尼茨','Tellnitz'],
    [628817,5444305,'普拉岑村','Pratzen'],
    [625670,5438585,'扎特恰尼旧堤','Žatčany','dam'],
    [633073,5449648,'旧驿站','Stará pošta'],
    [633343,5444940,'克热诺维茨','Krenowitz'],
    [625893,5447709,'施拉帕尼茨','Schlapanitz'],
    [626346,5444217,'科贝尔尼茨','Kobelnitz'],
    [628276,5440553,'奥耶兹德','Aujest'],
    [625576,5441542,'索科尔尼茨','Sokolnitz'],
    [630586,5445115,'旧葡萄园高地','Staré vinohrady','hill'],
    [630203,5447426,'布拉索维茨','Blasowitz'],
    [623687,5438040,'梅尼茨','Měnín'],
    [637111,5451549,'劳斯尼茨','Rousínov'],
    [627039,5445839,'蓬托维茨','Puntowitz'],
    [621503,5445097,'图拉斯','Turas']
  ]
};
