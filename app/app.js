'use strict';
// presets: code = what a number stays filed under for good, whatever its label is changed to; from / to = the two spots; at = the line on the little picture, in shares of its size (GHOST in guide.js);
// on = the surface it is taken from unless somebody says otherwise; coat = the ends where the depth of the coat adds to the length. Every one is a straight distance from spot to spot, not along the body.
const preset = (code, label, from, to, at, on = 'fur', coat = 'ab') => ({ code, label, from, to, at, on, coat });
const SIDE = [preset('side.head', 'ความสูงหัว', 'ยอดหัว ไม่นับหู', 'ปลายคาง', [.2, .08, .1, .31]), preset('side.face', 'ความลึกปากถึงแก้ม', 'หน้าสุดของปาก', 'แก้มใต้หู ตรงที่คอเริ่ม', [.01, .25, .17, .32], 'fur', 'b'), preset('side.ear', 'ความยาวหู', 'กลางโคนหู', 'ปลายหู', [.21, .14, .21, .01], 'fur', 'b'), preset('side.earWidth', 'ความกว้างหู', 'ขอบหูด้านหน้า ตรงที่กว้างสุด', 'ขอบหูด้านหลัง ระดับเดียวกัน', [.17, .09, .26, .09], 'fur', ''),
  preset('side.height', 'ความสูงหัวถึงเท้า', 'จุดสูงสุดของหัว ไม่นับหูและจุกผม', 'พื้นที่อยู่ใต้หัวตรง ๆ ในแนวดิ่ง', [.17, .09, .17, .98], 'fur', 'a'), preset('side.withers', 'ความสูงถึงหัวไหล่', 'สันหลังตรงเหนือขาหน้า', 'พื้นที่อยู่ใต้จุดนั้นตรง ๆ ในแนวดิ่ง', [.36, .27, .36, .98], 'fur', 'a'), preset('side.rump', 'ความสูงสะโพก', 'สันหลังตรงเหนือขาหลัง', 'พื้นที่อยู่ใต้จุดนั้นตรง ๆ ในแนวดิ่ง', [.78, .28, .78, .98], 'fur', 'a'),
  preset('side.nose', 'ความยาวจมูกถึงก้น', 'ปลายจมูก', 'ก้นจุดหลังสุด ไม่นับหาง', [.01, .25, .89, .42], 'fur', 'b'), preset('side.whole', 'ความยาวจมูกถึงหาง', 'ปลายจมูก', 'จุดหลังสุดของหาง ตามท่าที่หางอยู่', [.01, .25, .98, .13], 'fur', 'b'), preset('side.length', 'ความยาวลำตัว', 'หน้าอกจุดหน้าสุด ใต้คอ', 'โคนหาง', [.25, .42, .88, .34], 'fur', 'a'),
  preset('side.neck', 'ความหนาคอ', 'สันคอ ตรงที่คอต่อกับหลัง', 'ใต้คอ ตรงที่คอต่อกับอก', [.36, .26, .25, .42]), preset('side.chest', 'ความลึกอก', 'สันหลังเหนือข้อศอกหน้า', 'ใต้อกหลังข้อศอกหน้า ในแนวดิ่ง', [.4, .25, .4, .58]),
  preset('side.foreleg', 'ความยาวขาหน้า', 'ด้านหลังขาหน้า ตรงที่ขาชิดลำตัว (ข้อศอก)', 'พื้นที่อยู่ใต้จุดนั้นตรง ๆ', [.38, .56, .38, .98], 'fur', ''), preset('side.hindleg', 'ความยาวขาหลัง', 'รอยพับที่ขาหลังต่อกับท้อง', 'พื้นที่อยู่ใต้จุดนั้นตรง ๆ', [.74, .58, .74, .98], 'fur', ''), preset('side.hock', 'ข้อเท้าหลังถึงพื้น', 'ปลายข้อเท้าหลัง จุดที่ยื่นไปข้างหลังสุด', 'ส้นเท้าหลังที่แตะพื้น', [.87, .78, .85, .98], 'fur', ''),
  preset('side.paw', 'ความยาวเท้าหน้า', 'ปลายเท้าหน้า ไม่นับเล็บ', 'ส้นเท้าหน้า', [.33, .97, .42, .97], 'fur', ''), preset('side.leg', 'ความหนาขาหน้า', 'ขอบขาด้านหน้า ครึ่งทางจากข้อศอกถึงพื้น', 'ขอบขาด้านหลัง ระดับเดียวกัน', [.34, .77, .42, .77]), preset('side.muzzle', 'ความยาวปาก', 'ปลายจมูก', 'รอยหักหน้าผากระหว่างตา', [.01, .24, .1, .17], 'skin', ''), preset('side.tail', 'ความยาวหาง', 'โคนหาง', 'ปลายหาง ตอนหางเหยียดตรง', [.87, .34, .98, .12], 'fur', 'b'),
  preset('side.tips', 'ความสูงถึงปลายหู', 'ปลายหูตอนหูอยู่ตามปกติ หรือปลายจุกผม', 'พื้นที่อยู่ใต้จุดนั้นตรง ๆ ในแนวดิ่ง', [.21, .01, .21, .98], 'fur', 'a'), preset('side.brow', 'หน้าผากถึงแนวโคนหู', 'หน้าผากเหนือตา จุดหน้าสุด', 'ตรงแนวโคนหูด้านหน้า ลากตามแนวนอนระดับเดียวกัน', [.12, .13, .24, .13], 'fur', 'a'), preset('side.hindpaw', 'ความยาวเท้าหลัง', 'ปลายเท้าหลัง ไม่นับเล็บ', 'ส้นเท้าหลังที่แตะพื้น', [.73, .97, .87, .97], 'fur', ''),
  preset('side.sit', 'ก้นถึงยอดหัว (ท่านั่ง)', 'ก้นจุดหลังสุดที่แตะพื้น ไม่นับหาง', 'ยอดหัว ไม่นับหู', [.92, .93, .23, .1]), preset('side.chin', 'ใต้คางถึงพื้น', 'ใต้คาง', 'พื้นที่อยู่ใต้คางตรง ๆ ในแนวดิ่ง', [.13, .3, .13, .98], 'fur', 'a'),
  preset('side.noseTop', 'ความสูงจมูกถึงพื้น', 'ด้านบนของจมูก', 'พื้นที่อยู่ใต้จุดนั้นตรง ๆ ในแนวดิ่ง', [.02, .23, .02, .98], 'skin', ''), preset('side.breast', 'ความสูงอกถึงพื้น', 'หน้าอกตรงรอยต่อกับคอ', 'พื้นที่อยู่ใต้จุดนั้นตรง ๆ ในแนวดิ่ง', [.25, .42, .25, .98], 'fur', '')];
const STAND = 'ยืนสี่ขาตรง หัวมองไปข้างหน้า น้ำหนักลงเท่ากันทุกขา', STANDS = { sit: 'นั่งตัวตรง ขาหน้าเหยียดตรงถึงพื้น หัวมองไปข้างหน้า สะโพกไม่เอียงไปข้างใดข้างหนึ่ง', lie: 'หมอบท้องติดพื้น ขาหน้าเหยียดไปข้างหน้าเท่ากัน หัวตั้งตรงมองไปข้างหน้า' }, standOf = (view, pose) => (view.stand === STAND && STANDS[pose]) || view.stand;
const VIEWS = {
  top: { name: 'มุมสูง', cell: '1/2', flat: true,
    place: 'วางบอร์ดใหญ่บนพื้นข้างตัวน้อง ถือกล้องขนานพื้น ถ้าถ่ายรูปเดียว ให้วัดความสูงของหลังจากพื้นไว้ใส่ในช่อง “ใกล้กล้องกว่าแผ่น”',
    care: 'ระวังเงาตัวเองบัง Marker', stand: STAND, presets: [preset('top.neck', 'ความกว้างคอ', 'ขอบคอด้านซ้าย ถัดจากหูไปทางหลัง', 'ขอบคอด้านขวา ระดับเดียวกัน', [.33, .24, .67, .24]), preset('top.head', 'ความกว้างหัว', 'ขอบหัวด้านซ้าย ตรงที่กว้างสุดหน้าโคนหู', 'ขอบหัวด้านขวา ระดับเดียวกัน', [.26, .15, .74, .15]), preset('top.shoulder', 'ความกว้างไหล่', 'ขอบไหล่ซ้าย ตรงที่กว้างสุด', 'ขอบไหล่ขวา ระดับเดียวกัน', [.26, .33, .74, .33]),
      preset('top.waist', 'ความกว้างเอว', 'ขอบเอวซ้าย ตรงที่แคบสุดระหว่างไหล่กับสะโพก', 'ขอบเอวขวา ระดับเดียวกัน', [.22, .5, .78, .5]), preset('top.hip', 'ความกว้างสะโพก', 'ขอบสะโพกซ้าย ตรงที่กว้างสุด', 'ขอบสะโพกขวา ระดับเดียวกัน', [.21, .64, .79, .64]), preset('top.back', 'ความยาวหลัง', 'โคนคอ ตรงแนวหัวไหล่', 'โคนหาง', [.5, .28, .5, .85], 'fur', '')] },
  left: { name: 'ด้านซ้าย', cell: '2/1',
    place: 'ตั้งบอร์ดใหญ่ให้ฉากกับพื้น ชิดด้านหางของน้อง ในแนวเดียวกับกลางลำตัว กล้องสูงเท่ากึ่งกลางลำตัว',
    care: 'ให้เห็นปลายเท้าครบ และตัวน้องขนานกับบอร์ด', stand: STAND, presets: SIDE },
  front: { name: 'หน้าตรง', cell: '2/2',
    place: 'ตั้งบอร์ดเล็กข้างศีรษะ ทางขวาของภาพ ห่างจากกล้องเท่ากับดวงตา',
    care: 'อย่าให้ขนหรือหูบังมุม Marker', stand: 'หน้ามองกล้องตรง ไม่ก้มไม่เอียง หูอยู่ตามปกติ', presets: [preset('front.ear', 'ความสูงหู', 'กลางโคนหู', 'ปลายหูข้างเดียวกัน', [.3, .27, .17, .04], 'fur', 'b'), preset('front.crown', 'ระยะระหว่างโคนหู', 'ขอบในของโคนหูข้างหนึ่ง', 'ขอบในของโคนหูอีกข้าง', [.36, .23, .64, .23], 'fur', ''), preset('front.gap', 'ระยะระหว่างหัวตา', 'หัวตาข้างหนึ่ง', 'หัวตาอีกข้าง', [.415, .46, .585, .46], 'skin'),
      preset('front.head', 'ความกว้างหัว', 'ปลายขนแก้มด้านหนึ่ง ตรงที่ขนพองกว้างสุด', 'ปลายขนแก้มอีกด้าน ระดับเดียวกัน', [.16, .5, .84, .5]), preset('front.eyes', 'ระยะห่างระหว่างตา', 'กลางตาดำข้างหนึ่ง', 'กลางตาดำอีกข้าง', [.36, .46, .64, .46], 'skin'),
      preset('front.eyeL', 'ขนาดตาซ้าย', 'หัวตาซ้ายของน้อง (อยู่ขวามือในรูป)', 'หางตาข้างเดียวกัน', [.585, .46, .695, .46], 'skin'), preset('front.eyeR', 'ขนาดตาขวา', 'หัวตาขวาของน้อง (อยู่ซ้ายมือในรูป)', 'หางตาข้างเดียวกัน', [.415, .46, .305, .46], 'skin'), preset('front.muzzle', 'ความกว้างปาก', 'ขอบปากด้านหนึ่ง ตรงที่กว้างสุด', 'ขอบปากอีกด้าน ระดับเดียวกัน', [.36, .68, .64, .68]), preset('front.nose', 'ความกว้างจมูก', 'ขอบจมูกด้านหนึ่ง', 'ขอบจมูกอีกด้าน ระดับเดียวกัน', [.44, .62, .56, .62], 'skin'),
      preset('front.ears', 'ระยะระหว่างปลายหู', 'ปลายหูข้างหนึ่ง', 'ปลายหูอีกข้าง', [.17, .04, .83, .04]), preset('front.face', 'ความสูงหัวหน้าตรง', 'ยอดหัว ไม่นับหู', 'ใต้คาง หรือปลายเครา', [.5, .17, .5, .83]), preset('front.chest', 'ความสูงช่วงอก', 'ใต้คาง ตรงที่คอต่อกับอก', 'ใต้อก ตรงกลางระหว่างขาหน้า', [.5, .82, .5, .99])] },
  body: { name: 'หน้าเต็มตัว', cell: '1/3',
    place: 'ตั้งบอร์ดใหญ่ข้างขาหน้า ทางขวาของภาพ ห่างจากกล้องเท่ากับขาหน้า กล้องสูงเท่าอก',
    care: 'ให้เห็นปลายเท้าหน้าครบทั้งสองข้าง', stand: STAND, presets: [preset('body.chest', 'ความกว้างอก', 'ขอบอกด้านหนึ่ง ตรงที่กว้างสุดเหนือขาหน้า', 'ขอบอกอีกด้าน ระดับเดียวกัน', [.22, .52, .78, .52]), preset('body.ruff', 'ความกว้างแผงคอ (ขนฟู)', 'ขอบขนแผงคอด้านหนึ่ง ตรงที่กว้างสุด', 'ขอบขนอีกด้าน ระดับเดียวกัน', [.25, .32, .75, .32]), preset('body.paw', 'ความกว้างเท้าหน้า', 'ขอบเท้าด้านหนึ่ง', 'ขอบเท้าอีกด้าน ระดับเดียวกัน', [.6, .97, .76, .97], 'fur', ''), preset('body.leg', 'ความกว้างขาหน้า', 'ปลายขนขาด้านหนึ่ง ตรงข้อเท้าเหนือเท้าขึ้นมา', 'ปลายขนขาอีกด้าน ระดับเดียวกัน', [.6, .89, .74, .89]), preset('body.foreleg', 'ความยาวขาหน้า', 'ข้อศอกหน้า', 'พื้นที่อยู่ใต้ข้อศอกตรง ๆ', [.33, .66, .33, .98], 'fur', '')] },
  right: { name: 'ด้านขวา', cell: '2/3',
    place: 'ตั้งบอร์ดใหญ่ให้ฉากกับพื้น ชิดด้านหางของน้อง ในแนวเดียวกับกลางลำตัว กล้องสูงเท่ากึ่งกลางลำตัว',
    care: 'ให้เห็นปลายเท้าครบ และตัวน้องขนานกับบอร์ด', stand: STAND, presets: SIDE },
  back: { name: 'ด้านหลัง', cell: '3/2',
    place: 'ตั้งบอร์ดใหญ่ข้างสะโพก ทางขวาของภาพ ห่างจากกล้องเท่ากับสะโพก กล้องสูงเท่าสะโพก',
    care: 'อย่าติด Marker บนหางหรือขน', stand: STAND, presets: [preset('back.tailLength', 'ความยาวหาง', 'โคนหาง', 'ปลายหาง ตามท่าที่หางอยู่ ถ้าหางม้วนให้ดึงเหยียดก่อน', [.5, .4, .66, .2], 'fur', 'b'), preset('back.tail', 'ความกว้างหาง', 'ขอบหางด้านหนึ่ง ตรงที่กว้างสุด', 'ขอบหางอีกด้าน ตั้งฉากกับหาง', [.54, .27, .62, .33]), preset('back.hip', 'ความกว้างสะโพก', 'ขอบสะโพกซ้าย ตรงที่กว้างสุด', 'ขอบสะโพกขวา ระดับเดียวกัน', [.16, .45, .84, .45]), preset('back.shoulder', 'ความกว้างไหล่', 'ขอบไหล่ซ้าย ตรงที่กว้างสุด', 'ขอบไหล่ขวา ระดับเดียวกัน', [.3, .22, .7, .22]),
      preset('back.midL', 'กึ่งกลางถึงซ้าย', 'กลางโคนหาง', 'ขอบสะโพกซ้าย ระดับเดียวกัน', [.5, .4, .17, .4], 'fur', 'b'), preset('back.midR', 'กึ่งกลางถึงขวา', 'กลางโคนหาง', 'ขอบสะโพกขวา ระดับเดียวกัน', [.5, .4, .83, .4], 'fur', 'b')] },
};
// What this workshop writes down of every animal, in the order of its own sheets (seven dogs: whatever stood on the first one, and whatever came back on three or more): these come first everywhere, and the list page goes by them.
const SHOP = 'front.ear front.crown front.eyeR front.gap front.nose front.muzzle front.head body.ruff body.chest body.leg body.paw side.head side.face side.brow side.muzzle side.ear side.earWidth side.tips side.height side.sit side.chin side.withers side.rump side.nose side.whole side.length side.neck side.chest side.foreleg side.hindleg side.hock side.paw side.hindpaw top.neck top.shoulder top.waist top.hip back.tailLength back.tail girth.neck girth.chest girth.tail'.split(' ');
// Four of those seven dogs sat or lay down. UNFIT = what a pose does not have, or what is only asked for in another one ('' = standing); AT = where the lines go on the picture of the animal in that pose.
const UNFIT = { '': ['side.sit', 'side.chin'], sit: ['side.hindleg', 'side.hock'], lie: ['side.sit', 'side.foreleg', 'side.hindleg', 'side.hock', 'side.breast', 'body.leg'] }, fits = (code, pose) => !(UNFIT[pose] || UNFIT['']).includes(code);
const AT = {
  sit: { 'side.head': [.25, .1, .15, .33], 'side.face': [.04, .26, .23, .32], 'side.brow': [.15, .14, .27, .14], 'side.noseTop': [.05, .24, .05, .98], 'side.breast': [.2, .46, .2, .98], 'side.muzzle': [.04, .24, .14, .18], 'side.ear': [.26, .14, .26, .01], 'side.earWidth': [.21, .09, .31, .09], 'side.tips': [.26, .01, .26, .98], 'side.height': [.21, .1, .21, .98], 'side.sit': [.92, .93, .23, .1], 'side.chin': [.15, .33, .15, .98], 'side.withers': [.46, .28, .46, .98], 'side.rump': [.74, .54, .74, .98], 'side.nose': [.04, .25, .93, .8], 'side.whole': [.04, .25, .99, .92],
    'side.length': [.19, .46, .93, .8], 'side.neck': [.38, .2, .18, .38], 'side.chest': [.52, .33, .37, .7], 'side.foreleg': [.34, .62, .34, .98], 'side.paw': [.23, .97, .34, .97], 'side.leg': [.25, .82, .34, .82], 'side.hindpaw': [.54, .97, .77, .97], 'side.tail': [.9, .93, .99, .9], 'body.chest': [.22, .56, .78, .56], 'back.tailLength': [.5, .93, .76, .96], 'back.tail': [.64, .89, .63, .99], 'back.hip': [.15, .7, .85, .7], 'back.shoulder': [.25, .4, .75, .4], 'back.midL': [.5, .7, .16, .7], 'back.midR': [.5, .7, .84, .7] },
  lie: { 'side.head': [.24, .36, .13, .59], 'side.face': [.03, .51, .2, .58], 'side.brow': [.13, .4, .25, .4], 'side.noseTop': [.04, .49, .04, .98], 'side.muzzle': [.03, .5, .12, .44], 'side.ear': [.24, .4, .24, .27], 'side.earWidth': [.19, .35, .29, .35], 'side.tips': [.24, .27, .24, .98], 'side.height': [.19, .36, .19, .98], 'side.chin': [.13, .59, .13, .98], 'side.withers': [.45, .57, .45, .98], 'side.rump': [.78, .59, .78, .98], 'side.nose': [.03, .51, .94, .76], 'side.whole': [.03, .51, .99, .93],
    'side.length': [.27, .74, .94, .76], 'side.neck': [.4, .53, .26, .7], 'side.chest': [.52, .56, .52, .96], 'side.paw': [.11, .97, .24, .97], 'side.hindpaw': [.66, .97, .86, .97], 'side.tail': [.92, .84, .99, .95], 'body.ruff': [.24, .62, .76, .62], 'body.chest': [.12, .82, .88, .82], 'body.paw': [.26, .97, .42, .97] } };
const placeOf = (p, pose) => (AT[pose]?.[p.code] ? { at: AT[pose][p.code], pose } : { at: p.at, pose: '' });
// Lengths round the body: name, width and depth of the place, both measured in photos.
const GIRTH = { 'girth.neck': ['รอบคอ', 'top.neck', 'side.neck'], 'girth.chest': ['รอบอก', 'body.chest', 'side.chest'], 'girth.tail': ['รอบหาง', 'back.tail', 'back.tail'] };
const presetOf = code => Object.values(VIEWS).flatMap(v => v.presets).find(p => p.code === code), labelOf = code => GIRTH[code]?.[0] || presetOf(code)?.label, titleOf = view => VIEWS[view]?.name || 'รอบตัวและสายวัด';
// How much nearer to the camera than the sheet a line lies when the sheet stands where `place` says, and give or take, in mm for a small animal. A near leg, a nose or a back seen from above is never level with the sheet, and
// 0 ±10 would be a wrong number with a narrow margin. It only fills in the boxes under the line; whoever has a ruler puts them right.
// ponytail: guessed from the photos of one dog, set them from real animals once there are some.
const NEAR = { 'side.foreleg': [40, 25], 'side.hindleg': [40, 25], 'side.hock': [40, 25], 'side.paw': [40, 25], 'side.leg': [40, 25], 'side.hindpaw': [40, 25], 'side.brow': [25, 25], 'side.ear': [50, 30], 'side.earWidth': [50, 30], 'side.face': [25, 25], 'front.ear': [-20, 20], 'front.ears': [-20, 20], 'front.crown': [-20, 20], 'front.head': [-25, 25], 'front.face': [0, 20], 'front.muzzle': [20, 20], 'front.nose': [35, 35], 'front.chest': [-20, 30],
  'body.chest': [0, 20], 'body.paw': [15, 15], 'back.tail': [20, 20], 'back.tailLength': [20, 20], 'back.shoulder': [-250, 80], 'top.neck': [250, 60], 'top.head': [280, 60], 'top.shoulder': [180, 60], 'top.waist': [175, 60], 'top.hip': [170, 60], 'top.back': [240, 60] };
function nearOf(pet, code) { // null = level with the sheet. Seen from above, the heights measured from the side say it better than the size of the animal
  if (!NEAR[code]) return null; const up = { s: 1, m: 1.6, l: 2.4 }[pet.size] || 1.6, all = code.startsWith('top.') ? summary(pet).flatMap(v => v.rows) : [], has = c => all.find(r => r.m.code === c && r.mm != null && !r.pose)?.mm, [head, back, rump, deep] = ['side.height', 'side.withers', 'side.rump', 'side.chest'].map(has);
  const known = { 'top.head': head && [head - 60 * up, 40 * up], 'top.neck': back && [back, 40 * up], 'top.shoulder': back && deep && [back - deep / 2, 25 * up], 'top.waist': back && deep && [back - deep / 2, 30 * up], 'top.hip': (rump || back) && deep && [(rump || back) - deep / 2, 30 * up], 'top.back': back && [back, 15 * up] }[code]; return (known || NEAR[code].map(v => v * up)).map(Math.round);
}
// These are the same however the body is held. Everything else belongs to the pose it was measured in, and to none when the animal was bent.
const STILL = new Set(['side.muzzle', 'side.ear', 'side.earWidth', 'side.head', 'side.face', 'side.brow', 'side.paw', 'side.hindpaw', 'body.paw', 'back.tail', 'front.crown', 'front.gap', 'front.face', 'top.head', 'front.head', 'front.eyes', 'front.eyeL', 'front.eyeR', 'front.muzzle', 'front.nose', 'front.ears', 'front.ear']), EARTIPS = new Set(['front.ear', 'front.ears', 'side.tips']), JAW = new Set(['front.head', 'front.muzzle', 'front.face', 'side.head', 'side.chin']);
// What this photo cannot tell: nothing that hangs on the pose from a bent animal (shot.posture), no ear tips while the ears lie back (shot.ears). A face that laughs (shot.grin) is wider and its chin lower: a true number, but never put together with one of a closed mouth.
const spoilt = (code, shot) => (!code ? '' : shot.posture === 'bent' && !STILL.has(code) ? 'bent' : shot.ears && EARTIPS.has(code) ? 'ears' : ''), laughs = (code, shot) => !!shot.grin && JAW.has(code);
const SPOILT = { bent: ['น้องก้มหัวหรือบิดตัวในรูปนี้', 'ถ่ายใหม่ตอนยืน นั่ง หรือหมอบตัวตรง'], ears: ['หูลู่ในรูปนี้', 'ถ่ายใหม่ตอนหูอยู่ตามปกติ'] };
// A view can be photographed in several rounds: the first is filed under its own name, later ones as left~2, left~3. No round ever takes another one's place.
const baseOf = key => key.split('~')[0], viewOf = key => VIEWS[baseOf(key)], roundOf = key => +(key.split('~')[1] || 1), isKey = key => /^[a-z]+(~[1-9]\d{0,2})?$/.test(key) && !!viewOf(key) && !/~1$/.test(key);
const roundsOf = (pet, view) => Object.keys(pet.shots).filter(k => baseOf(k) === view).sort((a, b) => roundOf(a) - roundOf(b)), nameOf = key => (viewOf(key)?.name || key) + (roundOf(key) > 1 ? ` รอบที่ ${roundOf(key)}` : '');
// What the spots lie on. From a photo alone only the outside of the coat is known, so that is what a number is unless somebody says otherwise; no fur is ever subtracted.
const SURFACE = { fur: 'ขอบขนด้านนอก', skin: 'ผิวที่มองเห็น', touch: 'คลำถึงตัวแล้วติดเครื่องหมาย' }, surfaceText = m => SURFACE[m.on] || 'ไม่ได้ระบุผิว';
const POSTURE = { sit: 'นั่ง', lie: 'หมอบ', bent: 'ก้มหัวหรือบิดตัว' }; // nothing = as the view asks for
const UNSEEN = { fur: 'ขนบังจุด', hid: 'มีอะไรบัง', guess: 'กะเอา' }; // m.seen, per end
const LEVEL = { pass: 'ผ่าน', rough: 'ประมาณการ', no: 'ยังใช้ไม่ได้' }; // see accept()
const ANDROID = /Android/i.test(navigator.userAgent), CAMERA = ANDROID ? 'กล้องของเครื่อง' : 'กล้อง iPhone ', BROWSER = ANDROID ? 'Chrome' : 'Safari';
const MAX_PIXELS = 12.6e6;                 // iOS refuses canvases over 16.7 MP
const DEFAULT_F35 = { file: 26, live: 29 }; // used when nothing is known about the lens; corrected by the camera-distance field
const WHY = { second: 'จุดหรือแผ่นในรูปที่ 2 ไม่ครบ', ends: 'ยังไม่ได้วางปลายสายครบ', sheet: 'แผ่น Marker งอหรือขยับ', moved: 'เปลี่ยนแผ่นอ้างอิงแล้วยังไม่ได้ยืนยันระยะเหลื่อม', lens: 'ต้องกรอกระยะกล้องก่อน', offset: 'ระยะเหลื่อมมากเกินไป', weak: 'แผ่นอ้างอิงเล็กหรือไกลเกินไปสำหรับเส้นนี้', gap: 'จุดในสองรูปไม่ตรงกัน', angle: 'สองรูปมุมใกล้กันไป' }; // reasons in m.bad, see value()
const MEND = { second: 'ชี้จุดเดิมในรูปที่ 2', ends: 'ลากปลายสายทั้งสองข้างไปที่จุดวัด', sheet: 'ติดแผ่นให้เรียบแล้วถ่ายใหม่', moved: 'ยืนยันระยะเหลื่อมในหน้าวัด', lens: 'กรอกระยะกล้องในหน้าวัด', offset: 'แก้ระยะเหลื่อมในหน้าวัด', weak: 'ถ่ายใหม่ด้วยบอร์ดใหญ่ หรือวางแผ่นให้ชิดขึ้น', gap: 'ลากจุดให้อยู่บนเส้นประ ถ้าไม่ได้ให้ถ่ายใหม่', angle: 'ถ่ายรูปที่ 2 ใหม่ให้มุมต่างกัน 20–40°' };
// m.main of a number that is only good enough to go by: what holds it back most, and what helps most
const ROUGH = {
  offset: ['ยังไม่รู้ระยะเหลื่อมแน่นอน', 'วัดระยะเหลื่อมด้วยไม้บรรทัดแล้วลดช่อง ± หรือวัดจาก 2 รูป'], lens: ['ยังไม่รู้ค่าเลนส์แน่นอน', 'กรอกระยะจริงจากเลนส์ถึงแผ่นใน “ปรับเทียบรูปนี้”'], spots: ['จุดที่วางยังหยาบ', 'ซูมเข้าแล้วขยับปลายสายทีละพิกเซล'],
  sheet: ['เส้นอยู่ไกลแผ่นเกินกว่าความคมของรูป', 'ถ่ายใหม่ที่ 2x ให้แผ่นชิดจุดวัดขึ้น หรือใช้' + CAMERA], blur: ['ภาพเบลอตรงแผ่น Marker', 'ถ่ายใหม่โดยถือกล้องให้นิ่งและแตะโฟกัสที่แผ่น'], dark: ['ภาพมืดเกินไป', 'เพิ่มแสงแล้วถ่ายใหม่'], bright: ['แสงสะท้อนหรือภาพสว่างจ้าเกินไป', 'หันแผ่นหลบแสงแล้วถ่ายใหม่'], sheets: ['แผ่นสองแผ่นที่ติดเสมอกันวัดได้ไม่เท่ากัน', 'ดูสาเหตุใต้รูปนี้'], print: ['ยังไม่รู้ขนาดจริงของแผ่นที่พิมพ์', 'วัดแผ่นด้วยไม้บรรทัด แล้วกรอกใน “ปรับเทียบรูปนี้”'], odd: ['Marker หนึ่งตัวอ่านผิดจนต้องตัดออก', 'ถ่ายใหม่ อย่าให้แสงสะท้อนหรือกระดาษงอตรง Marker'],
  unseen: ['มีปลายที่มองไม่เห็นชัด', 'แหวกขนหรือจัดท่าให้เห็นจุดนั้นแล้วถ่ายใหม่'],
  lone: ['อ้างอิง Marker ตัวเดียว ไม่มีอะไรตรวจทาน', 'ถ่ายใหม่โดยใช้บอร์ดที่มี 4 Marker'], alike: ['ยังยืนยันไม่ได้ว่าจุดในสองรูปเป็นจุดเดียวกัน', 'เปิดรูปที่ 2 แตะปลายสายทีละข้าง แล้วเทียบกับภาพเล็กจากรูปแรก'], split: ['สองรอบได้ไม่เท่ากัน', 'วัดรอบที่ 3 ในท่าเดิม'],
};
const CHANGED = { app: 'แอปรุ่นใหม่คำนวณใหม่', scale: 'แก้ขนาดแผ่นที่พิมพ์', lens: 'แก้ค่าเลนส์', sheet: 'เปลี่ยนแผ่นอ้างอิง', second: 'ถ่ายรูปที่ 2 ใหม่' }; // m.was[].why, see remeasure()

// ---------- small helpers ----------
const app = document.getElementById('app');
function el(tag, props, ...kids) { // text always goes in as text nodes, never as HTML
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) k in e && !k.includes('-') ? (e[k] = v) : e.setAttribute(k, v);
  e.append(...kids.flat().filter(x => x != null && x !== false));
  return e;
}
const button = (text, onclick, className = '') => el('button', { type: 'button', onclick, className }, text);
const tape = share => el('span', { className: 'tape', 'aria-hidden': 'true' }, share > 0 && el('i', { style: `width:${Math.round(100 * share)}%` })); // how much of something is there, as a tape pulled out so far
const show = (...nodes) => { app.replaceChildren(...nodes.flat()); scrollTo(0, 0); };
const setting = (k, v) => { if (v === undefined) return +localStorage.getItem(k) || null; localStorage.setItem(k, v); };
function dialog(...kids) {
  const d = el('dialog', { className: 'stack' }, ...kids);
  d.addEventListener('close', () => d.remove());
  if (kids[0]?.tagName === 'H2' && !d.querySelector('input:not([type=file]):not([type=checkbox]), textarea')) Object.assign(kids[0], { tabIndex: -1, autofocus: true }); // otherwise the first button gets the focus, and a long text is scrolled down to it
  document.body.append(d); d.showModal(); return d;
}
const typed = text => { const v = amount(text); if (text.trim() && Number.isNaN(v)) tell('อ่านตัวเลขไม่ได้', `“${text.trim().slice(0, 30)}” ไม่ใช่ตัวเลขทั้งหมด จึงยังใช้ค่าเดิม กรอกเฉพาะตัวเลข เช่น 98.5`); return v; };
const tell = (title, text) => { const d = dialog(el('h2', {}, title), el('p', {}, text), button('ตกลง', () => d.close(), 'main')); };
async function busy(text, work) {
  const b = el('div', { className: 'busy', role: 'status' }, text); document.body.append(b);
  try { return await work(); } catch (e) { console.error(e); tell('ทำรายการนี้ไม่สำเร็จ', String(e?.message ?? e)); } finally { b.remove(); }
}

// ---------- storage: pet records and photo files kept apart so an edit never rewrites photos ----------
const db = new Promise((ok, no) => {
  const r = indexedDB.open('pet-measure', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('pets', { keyPath: 'id' }); r.result.createObjectStore('photos'); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(new Error(`เปิดที่เก็บข้อมูลไม่ได้ ถ้าใช้โหมดส่วนตัวของ ${BROWSER} ให้ปิดก่อน`));
});
// names: one store or several. Everything act() asks for lands together or not at all.
async function store(names, mode, act) {
  const tx = (await db).transaction(names, mode), done = new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => no(new Error(tx.error?.name === 'QuotaExceededError' ? 'พื้นที่ในเครื่องเต็ม ลบรูปหรือแอปที่ไม่ใช้แล้วลองใหม่' : `บันทึกข้อมูลไม่ได้ (${tx.error?.name || 'ไม่ทราบสาเหตุ'})`)); });
  let req; try { req = act(...[names].flat().map(n => tx.objectStore(n))); } catch (e) { done.catch(() => {}); tx.abort(); throw e; }
  await done; return req?.result;
}
const BOTH = ['pets', 'photos'];
// Writes go one after another, and each names the version it started from: a window left open elsewhere cannot put old numbers under a new photo.
let writes = Promise.resolve(); const written = () => writes.catch(() => {});
// What is stored is what there was when asked, not what the screen has become while waiting its turn. rev = NaN: see recalibrate.
const write = (pet, next = pet, files) => { // next = null deletes the profile
  const copy = next && structuredClone(next);
  return writes = written().then(async () => {
  if (Number.isNaN(pet.rev)) throw new Error('การแก้ก่อนหน้านี้บันทึกไม่ได้ จึงเปิดข้อมูลที่บันทึกไว้ให้แล้ว สิ่งที่เพิ่งแก้ในหน้านี้ไม่ได้บันทึก');
  let clash = false, failed; const rev = pet.rev ?? -1, to = rev < 0 ? Math.floor(Math.random() * 2 ** 50) : rev + 1; // a profile that is new or back from a backup starts anywhere, so it never counts from a version seen before it was deleted
  try {
    await store(BOTH, 'readwrite', (pets, photos) => {
      const now = pets.get(pet.id); now.onsuccess = () => {
        try { clash = (now.result ? now.result.rev || 0 : -1) !== rev; if (clash) return now.transaction.abort(); files?.(photos); copy ? pets.put({ ...copy, rev: to }) : pets.delete(pet.id); } catch (e) { failed = e; now.transaction.abort(); }
      };
    });
  } catch (e) { if (!clash) throw failed || e; setTimeout(route); throw new Error('โปรไฟล์นี้ถูกแก้หรือลบจากอีกหน้าต่างหนึ่ง เปิดข้อมูลล่าสุดให้แล้ว สิ่งที่เพิ่งแก้ในหน้านี้ไม่ได้บันทึก'); }
  pet.rev = to;
  });
};
const allPets = async () => { await written(); return store('pets', 'readonly', s => s.getAll()); };
// numbers are worked out again on every load, so a stored one can never outlive the photo or lens it came from
const fromStore = p => { if (p) { p.rev ||= 0; Object.values(p.shots).forEach(refresh); } return p; };
// The first release wrote a typed camera distance over the focal length without a trace, not even of the sheet it was typed for: without `known`, the lens is what the photo itself says.
// Corners read by the releases before this one all lie a few tenths of a pixel too far in; a whole sheet says how far (evenOut). blur: 0 = that has been done.
function refresh(shot) { for (const p of [shot, shot.second]) if (p) { if (!p.known) p.f = ownLens(p); if (p.blur == null) { p.markers = evenOut(p.markers); p.blur = 0; } } remeasure(shot, 'app'); }
const getPet = async id => { await written(); return fromStore(await store('pets', 'readonly', s => s.get(id))); };
const savePet = pet => write(pet).then(() => true, e => { tell('บันทึกไม่สำเร็จ', e.message); return false; });
// raw bytes, not Blobs: Safari refuses to store a Blob in private tabs
const pack = async blob => ({ type: blob.type, bytes: await blob.arrayBuffer() }), unpack = p => p && new Blob([p.bytes], { type: p.type });
// Fingerprint of a photo file or a text. photo.sha belongs to the file its markers were read from; records made before it existed get theirs at the next backup.
const sha = async what => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await new Blob([what]).arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('');
const getPhoto = async key => unpack(await store('photos', 'readonly', s => s.get(key)));
const photoKey = (id, view, second) => `${id}/${view}${second ? '/2' : ''}`;
const newDraft = (id, view) => `${id}/${view}/draft/${Date.now()}`; // photo 1 of a pair still waiting for photo 2; every one keeps its own place
const photosOf = id => IDBKeyRange.bound(id + '/', id + '/\uffff');

// ---------- marker detection worker ----------
let worker, jobs = new Map(), jobId = 0;
function detect(image) {
  if (!worker) {
    worker = new Worker('worker.js');
    const fail = m => { jobs.forEach(j => j.no(new Error(m))); jobs.clear(); worker = null; };
    worker.onmessage = ({ data }) => { const j = jobs.get(data.id); jobs.delete(data.id); data.error ? j?.no(new Error(data.error)) : j?.ok(data.edge !== undefined ? data.edge : Object.assign(data.markers, { flaw: data.flaw, blur: data.blur })); }; // see assessImage() and markerEdges()
    worker.onerror = () => fail('โหลดตัวตรวจ Marker ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่');
  }
  return new Promise((ok, no) => {
    const id = ++jobId, { width, height, box, not } = image, buffer = image.data.buffer; // box: find the edge of the animal in there instead, see cutOut()
    jobs.set(id, { ok, no }); worker.postMessage({ id, buffer, width, height, box, not }, [buffer]);
  });
}

// The picture as one byte a pixel, read strip by strip so that no second copy in colour ever exists.
function greyOf(g, width, height) {
  const data = new Uint8Array(width * height), rows = Math.max(1, Math.floor(2 ** 20 / width)); for (let y = 0; y < height; y += rows) toGrey(g.getImageData(0, y, width, Math.min(rows, height - y)).data, data, y * width);
  return { data, width, height };
}
async function photoCanvas(blob) {
  const url = URL.createObjectURL(blob), img = new Image();
  try {
    img.src = url;
    await img.decode().catch(() => { throw new Error('เปิดรูปนี้ไม่ได้ ใช้ไฟล์ JPEG, PNG หรือรูปจากแอปรูปภาพ'); });
    const k = Math.min(1, Math.sqrt(MAX_PIXELS / (img.naturalWidth * img.naturalHeight)));
    const c = el('canvas', { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
    c.getContext('2d', { willReadFrequently: false }).drawImage(img, 0, 0, c.width, c.height);
    c.size = [img.naturalWidth, img.naturalHeight];
    return c;
  } finally { img.removeAttribute('src'); URL.revokeObjectURL(url); } // Safari keeps the decoded picture as long as the element has it
}

// ---------- printed sheets ----------
// Each printing has its own true size. A photo keeps a copy of what it was worked out with (shot.paper, shot.printScale, shot.scaleErr), so measuring or choosing another sheet later never touches it.
const papers = () => { try { const p = JSON.parse(localStorage.getItem('papers')); if (Array.isArray(p) && p.length) return p; } catch {} const old = setting('printScale'); return [{ id: 'p1', name: 'แผ่นที่ 1', scale: old || 1, err: old ? SCALE_ERR.line : SCALE_ERR.none }]; };
const paperNow = () => papers().find(p => p.id === localStorage.getItem('paper')) || papers()[0];
const paperCopy = ({ id, name, scale, err, edition, printed }) => ({ printScale: scale, scaleErr: err, paper: { id, name, ...(edition && { edition }), ...(printed && { printed }) } });
// Sheets from a backup. The one in use there comes first in the file, so on a phone that has measured none it is the one in use here. What this phone has stays: another sheet of the same id gets a new one.
function addPapers(list) {
  const all = localStorage.getItem('papers') || setting('printScale') ? papers() : [], had = all.length, added = ' จากไฟล์สำรอง', renamed = p => (p.name.endsWith(added) ? p.name : p.name + added), same = (q, p) => [p.name, renamed(p)].includes(q.name) && sameScale(q.scale, p.scale) && ['err', 'printed', 'edition'].every(k => q[k] === p[k]); let n = 0;
  for (const p of list.filter(p => p.err < SCALE_ERR.none)) {
    const mine = all.find(q => q.id === p.id); if (mine && all.some(q => same(q, p))) continue;
    all.push(mine ? { ...p, id: Date.now().toString(36) + all.length, name: renamed(p) } : p); n++;
  }
  if (n) localStorage.setItem('papers', JSON.stringify(all)); if (n && !had) localStorage.removeItem('paper'); return n;
}
const sameScale = (a, b) => perAxis(a).every((v, i) => Math.abs(v - perAxis(b)[i]) < 1e-6), percent = scale => (sameScale(scale, perAxis(scale)[0]) ? `${+(perAxis(scale)[0] * 100).toFixed(2)}%` : `กว้าง ${(perAxis(scale)[0] * 100).toFixed(2)}% สูง ${(perAxis(scale)[1] * 100).toFixed(2)}%`);
const RULERS = { sides: ['เส้นยาวสองเส้นบนบอร์ดใหญ่ หรือขอบดำนอกสุด', [180, 250]], line: ['เส้น 100 มม. (รู้แค่แนวนอน)', [100]] };
// Ruler readings of a sheet, three each way. done(scale, err) once they are good enough to use.
function rulerDialog(name, done, more = []) {
  const kind = el('select', { 'aria-label': 'วัดตรงไหน', onchange: () => draw() }, Object.entries(RULERS).map(([k, [t]]) => el('option', { value: k }, t))), rows = el('div', { className: 'stack' }), said = el('p', { className: 'note bad', hidden: true }); let boxes = [], warned = false;
  const draw = () => { warned = false; said.hidden = true; boxes = RULERS[kind.value][1].map((mm, i) => [mm, Array.from({ length: 3 }, (_, n) => el('input', { type: 'text', inputMode: 'decimal', 'aria-label': `${i ? 'แนวตั้ง' : 'แนวนอน'} ครั้งที่ ${n + 1}`, oninput: () => { warned = false; said.hidden = true; } }))]); rows.replaceChildren(...boxes.map(([mm, b], i) => el('div', { className: 'stack' }, el('span', {}, `${i ? 'แนวตั้ง' : 'แนวนอน'} ควรได้ ${mm} มม.`), el('div', { className: 'three' }, b)))); };
  const warn = text => { said.textContent = text; said.hidden = false; };
  const d = dialog(el('h2', {}, name), el('p', {}, 'วางไม้บรรทัดเหล็กแนบแผ่น อ่านให้ละเอียดครึ่งมิลลิเมตร ยกไม้บรรทัดขึ้นวางใหม่ทุกครั้ง'), ...more, kind, rows, said, button('ใช้ค่านี้', () => {
    const got = boxes.map(([mm, b]) => scaleFrom(b.map(x => x.value).filter(t => t.trim()).map(amount), mm)); if (got.includes(null)) return warn('กรอกแต่ละแนวอย่างน้อยหนึ่งครั้ง เป็นตัวเลขมิลลิเมตรที่ใกล้ความยาวที่ควรได้');
    const far = Math.max(...got.map(g => g.spread)); if (far > SPREAD + 1e-9 && !warned) { warned = true; return warn(`แต่ละครั้งต่างกันถึง ${far.toFixed(1)} มม. แปลว่าอ่านพลาดอย่างน้อยหนึ่งครั้ง วัดใหม่ หรือกดอีกครั้งเพื่อใช้ค่ากลาง`); }
    if (done(got.length > 1 ? got.map(g => g.scale) : got[0].scale, SCALE_ERR[kind.value]) !== false) d.close();
  }, 'main'), button('ยกเลิก', () => d.close(), 'quiet')); draw();
}
function editPaper(p) { // p = one of papers(), or a new one
  const name = el('input', { value: p.name, maxLength: 40 }), printed = el('input', { type: 'date', value: p.printed || new Date().toISOString().slice(0, 10) }), edition = el('select', {}, [1, 2].map(n => el('option', { value: n, selected: n === (p.edition || 2) }, n === 1 ? 'รุ่น 1 ไม่มีเลขรุ่นบนแผ่น' : `รุ่น ${n}`)));
  rulerDialog('วัดขนาดแผ่นที่พิมพ์', (scale, err) => {
    const all = papers(), at = all.findIndex(q => q.id === p.id), now = { ...p, name: name.value.trim() || p.name, printed: printed.value, edition: +edition.value, scale, err }; at < 0 ? all.push(now) : (all[at] = now);
    localStorage.setItem('papers', JSON.stringify(all)); localStorage.setItem('paper', now.id);
    if (at >= 0 && !sameScale(p.scale, scale)) Object.keys(localStorage).filter(k => k.startsWith('focal-')).forEach(k => localStorage.removeItem(k)); // lenses worked out with the wrong ruler
    home();
  }, [el('label', {}, 'ชื่อแผ่น เขียนไว้หลังแผ่นด้วย', name), el('label', {}, 'วันที่พิมพ์', printed), el('label', {}, 'รุ่นของไฟล์ PDF', edition)]);
}

// Is the sheet flat? Worked out from a few photos of nothing but the sheet, see boardHealth().
function checkBoard() {
  const file = el('input', { type: 'file', accept: 'image/jpeg,image/png', multiple: true, hidden: true, onchange: () => { const files = [...file.files].slice(0, 6); d.close(); if (files.length) busy('กำลังตรวจแผ่น…', async () => {
    const photos = []; for (const f of files) photos.push((await analyse(f, 'file')).photo);
    const r = boardHealth(photos.filter(p => !p.flaw && !p.cut), 'big', paperNow().scale); if (!r) return tell('ยังตรวจไม่ได้', 'ต้องมีอย่างน้อย 3 รูปที่คมชัด เห็น Marker ใหญ่ครบ 4 ดวง และถ่ายจากคนละด้าน เอียงราว 25–35° รูปละด้าน');
    const { x, y } = planeCorners(MARKERS[r.id])[0], where = (y < 125 ? 'บน' : 'ล่าง') + (x < 90 ? 'ซ้าย' : 'ขวา');
    tell(r.flat ? 'แผ่นเรียบดี' : `แผ่นไม่เรียบที่มุม${where}`, r.flat ? `จุดที่ไม่เรียบที่สุดอ่านได้ ${r.lift.toFixed(1)} มม. จาก ${r.photos} รูป ใช้วัดได้` : `อ่านได้ ${r.lift.toFixed(1)} มม. จาก ${r.photos} รูป ของจริงมักสูงกว่านี้ 2–4 เท่า ติดแผ่นลงบนแผ่นแข็งให้เรียบทั้งใบ แล้วตรวจใหม่ก่อนใช้วัด`);
  }); } });
  const d = dialog(el('h2', {}, 'ตรวจว่าแผ่นเรียบ'), el('p', {}, `วางแผ่นใหญ่บนโต๊ะ อย่าขยับแผ่นระหว่างถ่าย ใช้${CAMERA}เลนส์ 1x ถ่าย 5 รูป รูปแรกตรงด้านบน อีก 4 รูปเอียงจากซ้าย ขวา บน และล่าง ด้านละรูป ให้แผ่นเต็มราวครึ่งภาพ แล้วเลือกทั้ง 5 รูปพร้อมกัน`), file, button('เลือกรูป', () => file.click(), 'main'), button('ยกเลิก', () => d.close(), 'quiet'));
}
// What this phone and this copy of the app can do, tried out for real. The report names no animal, so it can be sent to whoever helps.
async function runDeviceChecks() {
  const rows = [], step = async (name, work) => { try { rows.push([name, ...await work()]); } catch (e) { rows.push([name, false, String(e?.message || e)]); } }, since = t => `${Math.round(performance.now() - t)} ms`;
  await busy('กำลังตรวจเครื่อง…', async () => {
    await step('กล้องในแอป', async () => { if (!navigator.mediaDevices?.getUserMedia) return [false, `เบราว์เซอร์นี้ไม่ให้เว็บใช้กล้อง เปิดด้วย ${BROWSER} หรือเลือกรูปจาก${CAMERA}แทน`]; const s = await openCamera().catch(e => { throw new Error(e.name === 'NotAllowedError' ? `ยังไม่อนุญาตกล้อง เปิดได้ในการตั้งค่า ${BROWSER} ของเว็บนี้` : `เปิดกล้องไม่ได้ (${e.name})`); }), t = s.getVideoTracks()[0], { width, height } = t.getSettings(), far = zoomRange(t).max, many = changesLens(t); s.getTracks().forEach(t => t.stop());
      return [Math.max(width, height) >= 1920 && !many, `${width}×${height} เลนส์ “${t.label}” ${far >= 2 ? 'ซูม 2x ได้' : 'ซูมในแอปไม่ได้'}${many ? ' แต่กล้องนี้สลับเลนส์เองได้ ให้ถ่ายด้วยแอปกล้องแล้วเลือกรูปแทน' : ''}`]; });
    await step('รูปเต็มความละเอียดจากในแอป', async () => { // ponytail: only reported. The camera of the app keeps taking frames until a real phone has shown that such a picture has the same view as the preview
      if (!window.ImageCapture || !navigator.mediaDevices?.getUserMedia) return [true, `เครื่องนี้ยังไม่ให้เว็บถ่าย ใช้ปุ่ม${CAMERA}เมื่อต้องการรูปคมที่สุด`]; const s = await openCamera();
      try { const t = performance.now(), b = await Promise.race([new ImageCapture(s.getVideoTracks()[0]).takePhoto(), new Promise((ok, no) => setTimeout(no, 6000, new Error('ไม่ได้รูปภายใน 6 วินาที')))]), i = await createImageBitmap(b), size = `${i.width}×${i.height}`; i.close(); return [true, `ถ่ายได้ ${size} ${(b.size / 1e6).toFixed(1)} MB เลนส์ ${exif(await b.slice(0, 262144).arrayBuffer())?.f35 || '-'} มม. ${since(t)}`]; } catch (e) { return [true, `ถ่ายไม่ได้ (${e.message}) ใช้ปุ่ม${CAMERA}แทน`]; } finally { s.getTracks().forEach(t => t.stop()); } });
    await step('อ่าน Marker บนภาพ 12 ล้านพิกเซล', async () => {
      const c = el('canvas', { width: 3024, height: 4032 }), g = c.getContext('2d'), t = performance.now(), k = 8, turn = 0.1, at = ({ x, y }) => ({ x: 900 + k * (x * Math.cos(turn) - y * Math.sin(turn)), y: 800 + k * (x * Math.sin(turn) + y * Math.cos(turn)) }), bits = [0xB532, 0x0F9A, 0x332D, 0x9946]; // DICT_4X4_50, ids 0 to 3
      g.fillStyle = '#fff'; g.fillRect(0, 0, 3024, 4032); g.setTransform(k * Math.cos(turn), k * Math.sin(turn), -k * Math.sin(turn), k * Math.cos(turn), 900, 800);
      bits.forEach((b, id) => { const [p, q] = planeCorners(MARKERS[id]), s = (q.x - p.x) / 6; g.fillStyle = '#000'; g.fillRect(p.x, p.y, 6 * s, 6 * s); g.fillStyle = '#fff'; for (let i = 0; i < 16; i++) if (b >> (15 - i) & 1) g.fillRect(p.x + (1 + i % 4) * s, p.y + (1 + (i >> 2)) * s, s, s); });
      const found = await detect(greyOf(g, 3024, 4032)); c.width = 0; const off = Math.max(0, ...found.flatMap(m => planeCorners(MARKERS[m.id]).map(at).map((p, i) => Math.hypot(p.x - m.corners[i].x, p.y - m.corners[i].y)))); return [found.length === 4 && off < 0.5, `พบ ${found.length} จาก 4 คลาดไม่เกิน ${off.toFixed(2)} พิกเซล ${since(t)}`];
    });
    await step('เขียนและอ่านที่เก็บข้อมูล 4 MB', async () => { const key = 'check', t = performance.now(), b = new Blob([Uint8Array.from({ length: 4e6 }, (_, i) => i * 31 + (i >> 8))]), p = await pack(b), was = await sha(b); try { await store('photos', 'readwrite', s => s.put(p, key)); return [await sha(await getPhoto(key)) === was, since(t)]; } finally { await store('photos', 'readwrite', s => s.delete(key)); } });
    await step('รูปและค่าที่เก็บไว้', async () => { const t = performance.now(); let n = 0, lost = 0, other = 0; const pets = await allPets(); for (const p of pets) for (const k in p.shots) for (const i of p.shots[k].second ? [0, 1] : [0]) { const b = await getPhoto(photoKey(p.id, k, i)), q = i ? p.shots[k].second : p.shots[k]; if (!b) lost++; else if (q.sha && await sha(b) !== q.sha) other++; else n++; } return [!lost && !other, `สัตว์เลี้ยง ${pets.length} ตัว รูปครบถ้วน ${n} รูป${lost ? ` หาย ${lost}` : ''}${other ? ` ไม่ตรงกับที่ใช้วัด ${other}` : ''} ${since(t)}`]; });
    await step('พื้นที่และการเก็บถาวร', async () => { const { usage, quota } = await navigator.storage.estimate(), kept = await navigator.storage.persisted(); return [kept && quota - usage > 5e8, `ใช้ ${(usage / 1e6).toFixed(0)} MB เหลือ ${((quota - usage) / 1e9).toFixed(1)} GB ${kept ? 'เก็บถาวร' : 'ระบบอาจลบเองได้ เพิ่มแอปไปยังหน้าจอโฮมแล้วเปิดจากไอคอน'}`]; });
    await step('ใช้ได้เมื่อไม่มีเน็ต', async () => { const sets = (await caches.keys()).filter(k => k.startsWith('pet-measure-')), box = sets.length && await caches.open(sets[0]), sizes = box ? await Promise.all((await box.keys()).map(async q => (await (await box.match(q)).blob()).size)) : [], files = sizes.length; return [files > 0 && sizes.every(n => n > 0) && !!navigator.serviceWorker.controller, files ? `ชุด ${sets.join(', ')} ${files} ไฟล์` : 'ยังไม่ได้เก็บแอปไว้ในเครื่อง ปิดแล้วเปิดแอปใหม่ขณะมีเน็ต']; });
    await step('บันทึกไฟล์สำรอง', async () => [true, navigator.canShare?.({ files: [new File(['x'], 'x.petbackup', { type: 'application/octet-stream' })] }) ? 'ผ่านหน้าต่างแชร์' : 'ดาวน์โหลด']);
    await step('เครื่อง', async () => [true, `${/Android [\d.]+/.exec(navigator.userAgent)?.[0] || /OS (\d+[_\d]*) like/.exec(navigator.userAgent)?.[1].replaceAll('_', '.') || 'ไม่ใช่มือถือ'} ${BROWSER} ${/(?:Version|Chrome)\/([\d.]+)/.exec(navigator.userAgent)?.[1] || '-'} จอ ${screen.width}×${screen.height}×${devicePixelRatio} ${matchMedia('(display-mode: standalone)').matches || navigator.standalone ? 'เปิดจากหน้าจอโฮม' : 'เปิดในเบราว์เซอร์'}`]);
  });
  const text = `ตรวจเครื่อง ${new Date().toLocaleString('th-TH')}\n` + rows.map(([n, ok, t]) => `${ok ? 'ผ่าน' : 'ไม่ผ่าน'} ${n}: ${t}`).join('\n');
  const d = dialog(el('h2', {}, rows.every(r => r[1]) ? 'เครื่องนี้พร้อมใช้' : 'มีข้อที่ควรดู'), rows.map(([n, ok, t]) => el('p', { className: ok ? '' : 'note bad' }, el('strong', {}, `${ok ? 'ผ่าน' : 'ไม่ผ่าน'} ${n}`), el('br'), t)), navigator.share && button('ส่งผลตรวจ', () => navigator.share({ text }).catch(() => {})), button('ปิด', () => d.close(), 'main')); return rows;
}

// ---------- home ----------
const news = el('div', { hidden: true }); // filled when a new release is ready
// Pictures another app sent here with the share menu of Android: sw.js keeps them until somebody says whose they are.
async function sentPhotos(pets) {
  const box = await window.caches?.has('sent-photos').then(is => is && caches.open('sent-photos')).catch(() => null), asked = box ? (await box.keys()).slice(-2) : []; if (!asked.length) return '';
  const files = await Promise.all(asked.map(async q => (await box.match(q)).blob())), clear = async () => { for (const q of await box.keys()) await box.delete(q); }, who = el('select', {}, pets.map(p => el('option', { value: p.id }, p.name))), where = el('select', {}, Object.entries(VIEWS).map(([k, v]) => el('option', { value: k }, v.name)));
  return el('section', { className: 'stack' }, el('h2', {}, `มีรูปส่งเข้ามา ${files.length} รูป`), pets.length ? [el('label', {}, 'ของตัวไหน', who), el('label', {}, 'มุมไหน', where)] : el('p', {}, 'เพิ่มสัตว์เลี้ยงก่อน แล้วเลือกว่ารูปนี้ของใคร'), el('div', { className: 'row' },
    pets.length > 0 && button('ใช้วัด', async () => { const pet = await getPet(who.value), had = roundsOf(pet, where.value), key = had.length ? `${where.value}~${roundOf(had.at(-1)) + 1}` : where.value; await newShot(pet, key, files, 'file'); if (pet.shots[key]) await clear(); }, 'main'), button('ทิ้งรูปนี้', async () => { await clear(); route(); }, 'quiet')));
}
// What has to be right before leaving for a client, as [is it, what it says, what mends it]. Only things known without opening the camera.
async function readiness(pets) {
  const kept = await navigator.storage?.persisted?.().catch(() => false), sets = window.caches ? (await caches.keys()).filter(k => k.startsWith('pet-measure-')) : [], saved = setting('saved-all'), days = saved && Math.floor((Date.now() - saved) / 864e5), sure = paperNow().err <= SCALE_ERR.sides;
  return [
    [sure, sure ? `วัดขนาด${paperNow().name}ด้วยไม้บรรทัดแล้ว` : `ยังไม่ได้วัด${paperNow().name}ด้วยไม้บรรทัดครบสองแนว ทุกค่าจะเป็นแค่ประมาณการ`, !sure && ['วัดแผ่น', () => editPaper(paperNow())]],
    [sets.length > 0 && !!navigator.serviceWorker?.controller, sets.length && navigator.serviceWorker?.controller ? 'เปิดแอปได้แม้ไม่มีเน็ต' : 'ยังเปิดตอนไม่มีเน็ตไม่ได้ ปิดแล้วเปิดแอปใหม่ขณะมีเน็ต'],
    [!!kept, kept ? 'เครื่องเก็บข้อมูลถาวร' : 'เครื่องอาจลบข้อมูลเองได้ เพิ่มแอปไปยังหน้าจอโฮมแล้วเปิดจากไอคอน'],
    ...(pets.length ? [[saved && days <= 7, !saved ? 'ยังไม่เคยสำรองข้อมูล' : `สำรองข้อมูลล่าสุด${days ? ` ${days} วันก่อน` : 'วันนี้'}`, !(saved && days <= 7) && ['สำรองเลย', () => backup()]]] : [])];
}
async function home() {
  const here = location.hash, pets = (await allPets()).sort((a, b) => b.created - a.created); if (location.hash !== here) return;
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const file = el('input', { type: 'file', hidden: true, onchange: e => e.target.files[0] && restore(e.target.files[0]) }), sent = await sentPhotos(pets), ready = await readiness(pets), left = ready.filter(r => !r[0]).length; if (location.hash !== here) return;
  show(
    el('header', { className: 'mat home' }, el('div', {}, el('h1', {}, 'วัดตัวน้อง'), el('p', {}, 'วัดสัดส่วนหมาแมวจากรูปถ่าย เทียบขนาดกับแผ่น Marker')), el('div', { className: 'hero', 'aria-hidden': 'true' }, shape('left'))),
    el('main', { className: 'wrap' }, news, sent,
      pets.length
        ? el('ul', { className: 'pets' }, pets.map(p => {
          const shots = Object.values(p.shots), t = (p.shots.front || shots[0])?.thumb, list = shopRows(p), done = list.filter(q => q.r || q.tape).length;
          return el('li', {}, el('button', { type: 'button', onclick: () => (location.hash = '/' + p.id) },
            t ? el('img', { className: 'thumb', src: t, alt: '' }) : el('div', { className: 'thumb' }, shape('front')),
            el('span', {}, p.name, el('small', {}, `${p.species} ถ่ายแล้ว ${Object.keys(VIEWS).filter(k => roundsOf(p, k).length).length} จาก ${Object.keys(VIEWS).length} มุม ได้ ${done}/${list.length} จุด`), tape(done / list.length))));
        }))
        : el('section', { className: 'stack' }, el('h2', {}, 'เริ่มวัดครั้งแรก'), el('ol', { className: 'steps' },
          el('li', {}, 'พิมพ์แผ่น Marker ที่ขนาดจริง 100% ลงกระดาษด้าน แล้วติดบนแผ่นแข็ง วัดเส้นยาวสองเส้นบนแผ่นด้วยไม้บรรทัด แล้วกรอกในหัวข้อ “แผ่นที่พิมพ์ไว้” ด้านล่าง'),
          el('li', {}, 'เพิ่มโปรไฟล์น้อง แล้วเลือกมุมที่จะถ่าย'),
          el('li', {}, 'วาง Marker ให้ห่างจากกล้องเท่ากับจุดที่จะวัด ถ่ายรูป แล้วลากปลายสายวัดไปที่จุดนั้น'))),
      el('div', { className: 'row' }, button('เพิ่มสัตว์เลี้ยง', addPet, 'main'), el('a', { className: 'btn', href: 'markers.pdf', target: '_blank' }, 'แผ่น Marker (PDF)')),
      isSecureContext && !installed && el('p', { className: 'note' }, ANDROID ? 'ก่อนเพิ่มสัตว์เลี้ยง แตะเมนูสามจุดใน Chrome แล้วเลือก “เพิ่มลงในหน้าจอหลัก” แล้วเปิดแอปจากไอคอนนั้น จะใช้ได้ตอนไม่มีเน็ต และขึ้นในเมนูแชร์รูปของเครื่อง' : 'ก่อนเพิ่มสัตว์เลี้ยง แตะปุ่มแชร์ใน Safari แล้วเลือก “เพิ่มไปยังหน้าจอโฮม” แล้วเปิดแอปจากไอคอนนั้นเสมอ เพราะข้อมูลใน Safari แยกกัน และอาจถูกล้างเมื่อไม่ได้เปิดใช้ 7 วัน'),
      el('details', { className: 'ready' }, el('summary', {}, 'ก่อนออกหน้างาน', el('span', { className: 'lv ' + (left ? 'rough' : 'pass') }, left ? `เหลือ ${left} ข้อ` : 'พร้อม')), el('ul', {}, ready.map(([ok, text, mend]) => el('li', { className: ok ? 'ok' : '' }, el('span', {}, text), mend && button(...mend)))), el('small', {}, 'พกแผ่น Marker สายวัด และแบตสำรอง ถ้าเพิ่งเปลี่ยนมือถือหรืออัปเดตเครื่อง ให้กด “ตรวจเครื่องนี้” ด้านล่างด้วย')),
      el('details', {}, el('summary', {}, 'แผ่นที่พิมพ์ไว้ และสำรองข้อมูล'), el('div', { className: 'stack' },
        papers().length > 1 ? el('label', {}, 'แผ่นที่จะใช้ถ่าย', el('select', { onchange: e => { localStorage.setItem('paper', e.target.value); home(); } }, papers().map(p => el('option', { value: p.id, selected: p.id === paperNow().id }, p.name)))) : '',
        el('p', { className: paperNow().err > SCALE_ERR.sides ? 'note' : '' }, `${paperNow().name}: ขนาดจริง ${percent(paperNow().scale)} ของแบบ` + (paperNow().err >= SCALE_ERR.none ? ' ยังไม่ได้วัดด้วยไม้บรรทัด ทุกค่าจึงเป็นแค่ประมาณการ เพราะเครื่องพิมพ์ที่ย่อให้พอดีหน้ากระดาษทำให้แผ่นเล็กลง 3–6%' : paperNow().err > SCALE_ERR.sides ? ' ยังไม่ได้วัดทั้งสองแนว ถ้าวัดครบ ค่า ± จะแคบลง' : '')),
        el('div', { className: 'row' }, button('วัดขนาดแผ่นนี้', () => editPaper(paperNow())), button('เพิ่มแผ่นใบใหม่', () => editPaper({ id: Date.now().toString(36), name: `แผ่นที่ ${papers().length + 1}` })), button('ตรวจว่าแผ่นเรียบ', checkBoard)),
        el('small', {}, 'พิมพ์คนละครั้งนับเป็นคนละแผ่น เพราะเครื่องพิมพ์ย่อขยายไม่เท่ากัน รูปที่ถ่ายไปแล้วใช้ขนาดเดิมของมันเสมอ แก้ได้ในหน้าวัดของรูปนั้น ถ้าแก้ขนาดแผ่นเดิม แอปจะลืมระยะกล้องที่เคยกรอกไว้'),
        el('div', { className: 'row' }, button('สำรองข้อมูลทั้งหมด', () => backup()), button('นำเข้าไฟล์สำรอง', () => file.click()), button('ตรวจเครื่องนี้', runDeviceChecks)), file,
        el('small', {}, 'รูปและค่าทั้งหมดอยู่ในเครื่องนี้เท่านั้น ไม่ถูกส่งออกไปไหน')))));
}

function addPet() {
  const name = el('input', { required: true, maxLength: 60, autocomplete: 'off' }), species = el('select', {}, ['สุนัข', 'แมว', 'อื่น ๆ'].map(s => el('option', {}, s)));
  const d = dialog(el('h2', {}, 'เพิ่มสัตว์เลี้ยง'), el('form', { className: 'stack', onsubmit: async e => {
    e.preventDefault(); if (!name.value.trim()) return;
    const pet = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name.value.trim(), species: species.value, note: '', created: Date.now(), shots: {} };
    if (!await savePet(pet)) return; navigator.storage?.persist?.(); d.close(); location.hash = '/' + pet.id;
  } }, el('label', {}, 'ชื่อ', name), el('label', {}, 'ชนิด', species), el('div', { className: 'row' }, el('button', { className: 'main' }, 'เพิ่มสัตว์เลี้ยง'), button('ยกเลิก', () => d.close(), 'quiet'))));
}

// ---------- pet profile ----------
// One line per measure and view: rounds of the same thing, in the same pose and on the same surface, put together. A line with a name of its own is the same thing as in
// another round only when somebody gave both the same name: not while it still has the name it came with, nor when one photo has that name twice.
const OTHER = 'วัดจุดอื่น', NAMELESS = 'ไม่มีชื่อ';
function summary(pet) {
  const views = Object.keys(VIEWS).map(view => {
    const groups = new Map(), twice = name => roundsOf(pet, view).some(k => pet.shots[k].measures.filter(m => (m.code || m.label) === name).length > 1);
    for (const key of roundsOf(pet, view)) { const shot = pet.shots[key]; for (const [i, m] of shot.measures.entries()) { const name = m.code || m.label, id = [name, m.on, shot.posture, spoilt(m.code, shot), laughs(m.code, shot), ...((!m.code && [OTHER, NAMELESS].includes(name)) || twice(name) ? [key, i] : [])].join('|'); groups.set(id, [...(groups.get(id) || []), { m, key, posture: shot.posture }]); } }
    return { view, rows: [...groups.values()].map(list => {
      const { m, key, posture } = list.at(-1), spoiled = SPOILT[spoilt(m.code, pet.shots[key])], grin = laughs(m.code, pet.shots[key]), r = spoiled ? null : aggregateSessions(list.map(q => q.m)), furs = list.map(q => q.m).findLast(q => q.on === 'fur' && q.furs)?.furs, kept = r ? list.filter((q, i) => q.m.mm != null && !r.out.includes(i)).map(q => q.m) : [], rough = kept.filter(q => q.level !== 'pass');
      const level = !r ? 'no' : r.split || r.margin > PASS(r.mm) || rough.length * 2 >= kept.length ? 'rough' : 'pass', main = r?.split ? 'split' : rough[0]?.main || 'spots', [why, mend] = level === 'no' ? (spoiled || [WHY[m.bad], MEND[m.bad]]) : level === 'rough' ? ROUGH[main] : [];
      return { label: m.label, m, key, pose: posture || '', bare: r && underFur(r, furs), surface: surfaceText(m), posture: POSTURE[posture], ...(grin && { grin }), stereo: kept.length > 0 && kept.every(q => q.stereo), ...r, tape: pet.tape?.[m.code], rounds: list.length, odd: r ? r.out.map(i => roundOf(list[i].key)) : [], level, why, mend };
    }) };
  }).filter(v => v.rows.length), more = byTape(pet, views.flatMap(v => v.rows)); return more.length ? [...views, { view: 'girth', rows: more }] : views;
}
// What no photo shows from one side: the way round, as an oval of the width and the depth measured in photos, and what somebody read off a tape. pet.tape = { code: mm }. A tape wins over the oval, a line in a photo over a tape.
// On this workshop's own sheets, by the oval and by the tape, in cm: neck 42.6 and 43, chest 53.4 and 52, hips 55.0 and 55. The tape goes round the tips of the coat and never flattens it, so where the two part (a ruff 66 and 57, a tail 15.7 and 12) width, depth and tape were most likely not taken at the same height; on the tail the sheet shows that.
// ponytail: 5% for neck and chest, far more for the tail, from a handful of readings; set them again once there are more. The workshop allows its own hand 10 mm.
const OVAL = { 'girth.tail': 0.25 }, TAPE_ERR = 10, around = (w, d) => { const [a, b] = [w / 2, d / 2], h = ((a - b) / (a + b)) ** 2; return Math.PI * (a + b) * (1 + 3 * h / (10 + Math.sqrt(4 - 3 * h))); };
function byTape(pet, rows) {
  const used = rows.filter(r => r.mm != null), made = (code, more) => ({ label: labelOf(code), m: { code, on: 'fur' }, key: null, pose: '', rounds: 1, odd: [], ...more });
  return SHOP.flatMap(code => {
    const tape = pet.tape?.[code], [, wide, deep] = GIRTH[code] || [], pair = wide && used.filter(r => r.m.code === wide).flatMap(a => used.filter(b => b.m.code === deep && b.pose === a.pose).map(b => [a, b]))[0];
    if (tape) return used.some(r => r.m.code === code) ? [] : made(code, { mm: tape, margin: Math.max(TAPE_ERR, 0.01 * tape), level: 'pass', surface: 'วัดด้วยสาย' }); if (!pair) return [];
    const [a, b] = pair, mm = around(a.mm, b.mm), margin = Math.hypot(around(a.mm + a.margin, b.mm) - mm, around(a.mm, b.mm + b.margin) - mm, (OVAL[code] || 0.05) * mm);
    return made(code, { mm, margin, pose: a.pose, posture: a.posture, level: 'rough', surface: 'คิดจากความกว้างกับความหนา', why: 'คิดเป็นวงรี ยังไม่ได้พันสาย', mend: 'พันสายที่ปลายขน ไม่ให้ขนยุบ แล้วกรอกใน “ใบวัดของร้าน”' });
  });
}
const about = r => [r.surface, r.tape && `สายวัด ${lengthText(r.tape)} มม.`, r.posture && `ท่า${r.posture}`, r.grin && 'ตอนยิ้มหรืออ้าปาก', r.stereo && 'จาก 2 รูป', r.bare && `ตัวจริงใต้ขนราว ${briefText(r.bare).join(' ±')} มม.`, r.rounds > 1 && `วัด ${r.rounds} รอบ`, r.odd.length && `ไม่นับรอบที่ ${r.odd.join(', ')} เพราะต่างจากรอบอื่นมาก`].filter(Boolean).join(', ');
// Left against right, only when both were measured in the same pose and on the same surface. As sure as the less sure of the two.
const symmetry = rows => {
  const of = code => rows.filter(r => r.mm > 0 && (r.m.code === code || (!r.m.code && r.label === { 'back.midL': 'กึ่งกลางถึงซ้าย', 'back.midR': 'กึ่งกลางถึงขวา' }[code]))), pair = of('back.midL').flatMap(l => of('back.midR').filter(r => r.m.on === l.m.on && r.posture === l.posture).map(r => [l, r]))[0];
  return pair ? { share: Math.round(Math.min(pair[0].mm, pair[1].mm) / Math.max(pair[0].mm, pair[1].mm) * 100), level: pair.every(r => r.level === 'pass') ? 'pass' : 'rough', about: [pair[0].surface, pair[0].posture && `ท่า${pair[0].posture}`].filter(Boolean).join(', ') } : null;
};
async function petScreen(id) {
  const here = location.hash, pet = await getPet(id); if (location.hash !== here) return; if (!pet) return (location.hash = '');
  const measured = summary(pet), rows = measured.flatMap(v => v.rows), list = shopRows(pet), done = list.filter(q => q.r || q.tape).length, count = level => rows.filter(r => r.level === level).length;
  const drafts = (await store('photos', 'readonly', s => s.getAllKeys(photosOf(id)))).filter(at => isKey(at.split('/')[1]) && at.split('/')[2] === 'draft'); if (location.hash !== here) return;
  show(
    el('header', { className: 'mat' }, button('‹ กลับ', () => (location.hash = ''), 'quiet'), el('h1', {}, pet.name)),
    el('div', { className: 'mat unfold' }, Object.entries(VIEWS).map(([k, v]) => {
      const all = roundsOf(pet, k), last = all.at(-1), s = pet.shots[last];
      return el('button', { type: 'button', className: s ? 'done' : '', style: `grid-area:${v.cell}`, onclick: () => (s ? (location.hash = `/${id}/${last}`) : capture(pet, k)) },
        s ? el('img', { src: s.thumb, alt: '' }) : shape(k, pet.work?.pose), el('span', {}, v.name, el('small', {}, !s ? 'ถ่ายรูป' : s.measures.some(m => m.mm != null) ? `วัดแล้ว ${s.measures.filter(m => m.mm != null).length} ค่า` : 'ยังไม่ได้วัด', all.length > 1 && ` ${all.length} รอบ`)));
    })),
    el('main', { className: 'wrap' },
      button([`ใบวัดของร้าน ${done}/${list.length}`, tape(done / list.length)], () => (location.hash = `/${id}/list`), 'go'),
      drafts.map(at => {
        const [, k, , when] = at.split('/');
        return el('section', { className: 'stack' }, el('p', { className: 'note' }, `${nameOf(k)}: ถ่ายรูปแรกไว้เมื่อ ${new Date(+when).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })} ยังไม่ได้ถ่ายรูปที่ 2`), el('div', { className: 'row' },
          button('ใช้รูปนี้', async () => {
            if (pet.shots[k] && !confirm('ใช้รูปนี้จะลบรูปเดิมและค่าที่วัดในมุมนี้ ใช้เลยไหม')) return;
            const d = await store('photos', 'readonly', s => s.get(at)); newShot(pet, k, [unpack(d)], 'live', { lens: d.lens, zoom: d.zoom, board: d.board, need: d.need, room: d.room, draft: at, paper: d.paper || { printScale: paperNow().scale, scaleErr: SCALE_ERR.none } }); // the releases before this one did not say which sheet it was: a number to go by until somebody does
          }, 'main'),
          button('ทิ้งรูปนี้', async () => { if (confirm('ทิ้งรูปนี้เลยไหม กู้คืนไม่ได้')) { await busy('กำลังลบ…', () => store('photos', 'readwrite', s => s.delete(at))); route(); } }, 'danger')),
          el('small', {}, 'ใช้รูปนี้แล้วเพิ่มรูปที่ 2 ได้ในหน้าวัด'));
      }),
      rows.length ? el('p', {}, [['pass', 'ผ่าน'], ['rough', 'ประมาณการ'], ['no', 'ยังใช้ไม่ได้']].map(([k, t]) => count(k) > 0 && el('span', { className: 'lv ' + k }, `${t} ${count(k)}`))) : '',
      rows.length ? measured.map(({ view, rows }) => el('table', {}, el('caption', {}, titleOf(view)), el('tbody', {},
        rows.map(r => el('tr', {}, el('td', {}, r.label, el('small', {}, ' ' + about(r)), r.level !== 'pass' && el('small', { className: 'mend' }, `${r.why} ${r.mend}`)), el('td', {}, r.mm == null ? '-' : [briefText(r)[0], el('small', {}, ` ±${briefText(r)[1]} มม.`)], el('span', { className: 'lv ' + r.level }, LEVEL[r.level])))),
        view === 'back' && [symmetry(rows)].filter(Boolean).map(s => el('tr', {}, el('td', {}, 'สมมาตรซ้ายขวา', el('small', {}, ' ' + s.about)), el('td', {}, s.share + '%', el('span', { className: 'lv ' + s.level }, LEVEL[s.level])))))))
        : el('p', {}, 'เลือกมุมด้านบนเพื่อถ่ายรูปแรก ค่าที่วัดได้จะมารวมกันตรงนี้'),
      rows.length > 0 && el('small', {}, '“ผ่าน” คือค่า ± ไม่เกิน 5 มม. และเส้นสั้นกว่า 5 ซม. ไม่เกิน 10% ของความยาว ± รวมการอ่าน Marker การวางจุด ค่าเลนส์ ขนาดแผ่นที่พิมพ์ และระยะเหลื่อมตามช่อง ± ของเส้นที่วัดจากรูปเดียว ไม่รวมน้องขยับระหว่างสองรูป และความหนาของขน ทุกค่าเป็นระยะตรงจากจุดถึงจุด'),
      el('label', {}, 'บันทึกเพิ่มเติม', el('textarea', { rows: 3, value: pet.note, onchange: e => { pet.note = e.target.value; savePet(pet); } })),
      el('div', { className: 'duo' },
        rows.length > 0 && button('ใบงานสักหลาด', () => (location.hash = `/${id}/work`), 'main'), rows.length > 0 && button('แชร์ค่าที่วัดได้', () => shareText(pet)), !rows.length && button('ขอรูปจากลูกค้า', () => askClient(pet)),
        button('ถ่ายรอบตัว 3 รอบ (โมเดล 3D)', () => askRounds(pet)), button('สำรองเฉพาะตัวนี้', () => backup(id)),
        button('เปลี่ยนชื่อ', async () => { const n = prompt('ชื่อใหม่', pet.name)?.trim(); if (n) { pet.name = n.slice(0, 60); await savePet(pet); petScreen(id); } }),
        button('ลบโปรไฟล์', async () => {
          if (!confirm(`ลบ ${pet.name} พร้อมรูปและค่าที่วัดทั้งหมด? กู้คืนไม่ได้`)) return;
          await busy('กำลังลบ…', async () => { await write(pet, null, photos => photos.delete(photosOf(id))); location.hash = ''; });
        }, 'danger'))));
}
async function shareText(pet) {
  const text = `${pet.name} (${pet.species})\n` + summary(pet).map(({ view, rows }) => `\n${titleOf(view)}\n` + rows.map(r =>
    `${r.label}: ` + (r.level === 'no' ? `ยังใช้ไม่ได้ (${r.why})` : `${briefText(r)[0]} มม. (±${briefText(r)[1]}) ${LEVEL[r.level]}${r.why ? ` เพราะ${r.why}` : ''}, ${about(r)}`)).join('\n')).join('\n') + '\n\nผ่าน = ใช้ได้ตามค่า ± / ประมาณการ = ใช้ดูคร่าว ๆ เท่านั้น';
  if (navigator.share) return navigator.share({ text }).catch(() => {});
  const d = dialog(el('h2', {}, 'ค่าที่วัดได้'), el('textarea', { rows: 12, readOnly: true, value: text }), button('ปิด', () => d.close(), 'main'));
}

// ---------- capture ----------
function capture(pet, key, second) { // second = add or replace only the second photo of this view
  const shot = pet.shots[key];
  if (second ? shot.measures.some(m => m.a2 || m.b2) && !confirm('ถ่ายรูปที่ 2 ใหม่จะลบจุดที่วางไว้ในรูปที่ 2 ต้องชี้จุดเดิมในรูปใหม่อีกครั้ง ตัวเลขจึงจะขึ้น ถ่ายใหม่ไหม') : shot?.measures.length && !confirm('ถ่ายใหม่จะลบรูปเดิมและค่าที่วัดในมุมนี้ ถ่ายใหม่เลยไหม')) return;
  capture1(pet, key, second);
}
function capture1(pet, key, second) { // the dialog itself; opened again when the pose is changed in it
  const v = viewOf(key), live = navigator.mediaDevices?.getUserMedia, pose = pet.work?.pose || '';
  const input = el('input', { type: 'file', accept: 'image/jpeg,image/png', multiple: !second, hidden: true, onchange: () => { const f = [...input.files].slice(0, 2); if (f.length) { d.close(); second ? addSecond(pet, key, f[0], 'file') : newShot(pet, key, f, 'file'); } } });
  pet.size ||= pet.species === 'แมว' ? 's' : 'm';
  const far = el('small', {}), tellDistance = () => { const [near, away] = [false, true].map(f => guideFor(baseOf(key), pet.size, f)?.dist / 10), wide = ['left', 'right'].includes(baseOf(key)); far.textContent = away ? `ยืนห่าง ${away.toFixed(0)} ซม. ใช้ 2x${wide ? ' ถือมือถือแนวนอน' : ''} จะเพี้ยนน้อยกว่ายืนใกล้ กล้องในแอปซูมให้เอง ถ้าที่แคบ ยืนห่าง ${near.toFixed(0)} ซม. ใช้ 1x` : `ยืนห่าง ${near.toFixed(0)} ซม. ใช้ 1x${wide ? ' ถือมือถือแนวนอน' : ''}`; }; tellDistance();
  const size = el('select', { onchange: () => { pet.size = size.value; savePet(pet); tellDistance(); } }, Object.entries(SIZES).map(([k, t]) => el('option', { value: k, selected: k === pet.size }, t)));
  const open = (text, mode, main) => button(text, () => { d.close(); liveCamera(pet, key, mode); }, main);
  const d = dialog(el('h2', {}, second ? 'ถ่ายรูปที่ 2' : `ถ่าย${nameOf(key)}`),
    !second && el('label', {}, 'ท่าของน้อง ให้ตรงกับท่าที่จะทำชิ้นงาน', el('select', { onchange: async e => { pet.work = { ...pet.work, pose: e.target.value || undefined }; await savePet(pet); d.close(); capture1(pet, key); } }, [['', 'ยืน'], ['sit', 'นั่ง'], ['lie', 'หมอบ']].map(([k, t]) => el('option', { value: k, selected: k === pose }, t)))), !second && el('p', {}, `ท่าน้อง: ${standOf(v, pose)}`), el('p', {}, second ? 'ก้าวไปด้านข้างให้มุมต่างจากรูปแรกราว 40° ยืนห่าง 1.5 เมตรให้ก้าวราว 1 เมตร ยืนห่าง 2 เมตรให้ก้าวราว 1.4 เมตร แล้วเล็งที่เดิม' : v.place),
    el('p', { className: 'note' }, second ? 'น้องต้องอยู่ท่าเดิม ห้ามขยับแผ่น Marker และต้องเห็นแผ่นเดิมในรูป' : v.care),
    !second && el('label', {}, 'ขนาดตัวน้อง', size), !second && far,
    live && (second ? open('เปิดกล้อง', 'second', 'main') : [open('ถ่าย 2 รูปต่อกัน (แม่นกว่า)', 'pair', 'main'), open('ถ่ายรูปเดียว', 'one', '')]),
    button(`ใช้${CAMERA}หรือเลือกรูป`, () => input.click(), live ? '' : 'main'),
    el('small', {}, second ? 'ใช้เลนส์เดียวกับรูปแรก' : `กล้องในแอปมีกรอบบอกตำแหน่ง ส่วน${CAMERA}ไม่มีกรอบแต่รูปคมกว่า เหมาะกับจุดเล็กหรือไกลแผ่น เช่น ดวงตา หรือหัวของน้องตัวใหญ่ เลือก 2 รูปพร้อมกันได้ ใช้รูปต้นฉบับ อย่าตัดขอบ ใช้เลนส์ 1x หรือ 2x ห้ามใช้ 0.5x`),
    !second && !pose && ['left', 'right'].includes(baseOf(key)) && el('details', {}, el('summary', {}, 'ท่าที่ทำให้ค่าผิด'), el('div', { className: 'poses' }, Object.entries(WRONG).map(([k, t]) => el('figure', {}, ghost(k), el('figcaption', {}, t))))),
    el('details', {}, el('summary', {}, 'ให้ Sony A7C ส่งรูปเข้ามือถือเองทุกครั้งที่กดชัตเตอร์'), el('ol', { className: 'steps' }, ['ลงแอป Transfer & Tagging ของ Sony ในมือถือ เปิดเมนู Import Guide แล้วเลือก Personal Hotspot', 'เปิดบลูทูธของกล้องที่ MENU > Network > Bluetooth Settings แล้วกด Write to the camera ในแอป เพื่อส่งค่าเชื่อมต่อเข้ากล้อง', 'เปิดฮอตสปอตของมือถือ แล้วให้กล้องต่อที่ MENU > Network > Wi-Fi Settings', 'MENU > Network > FTP Transfer Func. ตั้ง FTP Function และ Auto Trans When Shot เป็น On', 'รอให้กล้องต่อติดก่อนค่อยถ่าย แล้วเลือกรูปที่เข้ามาด้วยปุ่มด้านบน' + (ANDROID ? '' : ' บน iPhone ให้เปิดแอปของ Sony ค้างไว้จนรูปเข้าครบ แล้วค่อยกลับมาที่นี่')].map(t => el('li', {}, t))), el('small', {}, 'ชื่อเมนูในกล้องอาจต่างไปเล็กน้อยตามรุ่นของซอฟต์แวร์กล้อง')),
    el('details', {}, el('summary', {}, 'ใช้รูปจาก Sony A7C หรือ POCO F7'), el('small', {}, 'Sony: ตั้งสัดส่วนภาพ 3:2 บันทึก JPEG เปิดแก้ความบิดเบี้ยวของเลนส์ในกล้อง (Lens Comp.) เป็น Auto ใช้เลนส์ช่วง 50–70 มม. ส่งรูปเข้ามือถือด้วยแอปของ Sony แบบขนาดเต็ม แล้วเลือกรูปตรงนี้ ส่วน POCO: สัดส่วน 4:3 ใช้ 1x ห้ามซูม ทั้งสองกล้องอย่าตัดขอบหรือแต่งรูปก่อน')), input, button('ยกเลิก', () => d.close(), 'quiet'));
}

async function analyse(blob, source, lens, zoom = 1) { // lens: name of the in-app camera that took it, zoom: how far it enlarged the middle
  const canvas = await photoCanvas(blob), { width: w, height: h } = canvas, info = source === 'file' ? exif(await blob.slice(0, 262144).arrayBuffer()) : null, from = source === 'file' && origin(info, ...canvas.size);
  const f35 = info?.f35 || null, learnt = lens && setting('focal-' + lens);
  const markers = await detect(greyOf(canvas.getContext('2d'), w, h)), { flaw, blur } = markers;
  const k = 240 / Math.min(w, h), t = el('canvas', { width: 240, height: 240 });
  t.getContext('2d').drawImage(canvas, (240 - w * k) / 2, (240 - h * k) / 2, w * k, h * k);
  const thumb = t.toDataURL('image/jpeg', 0.8);
  canvas.width = t.width = 0; // hand the memory back before the next photo is decoded
  return { photo: { w, h, ...(source === 'file' && { whole: from === 'whole' || from === 'other' }), ...(from === 'other' && { other: true }), ...(from === 'cut' && { cut: true }), blur: blur || 0, sha: await sha(blob), markers: [...markers], ...(flaw && { flaw }), source, f35, f: f35 ? focalFrom35(f35, w, h) : focalGuess(source, lens) * across({ w, h, zoom }), ...(lens && { lens }), ...(zoom !== 1 && { zoom }), ...(learnt && { known: 2 }) }, thumb };
}
// Focal length as a fraction of the picture's diagonal. photo.known: 1 = worked out from a distance typed in for that photo, 2 = carried over from the same lens
// photo.taped = that distance and the sheet it was measured to, kept because the focal length has to be worked out again when the print scale is corrected
const focalGuess = (source, lens) => (lens && setting('focal-' + lens)) || DEFAULT_F35[source] / 43.2666;
const across = p => Math.hypot(p.w, p.h) * (p.zoom || 1); // the diagonal the whole picture would have at this scale: enlarging the middle makes it longer and leaves the lens what it is
const ownLens = p => p.f35 ? focalFrom35(p.f35, p.w, p.h) : focalGuess(p.source) * across(p);
function applyTaped(p, scale) { // false = not usable, and nothing is changed
  const { board, mm } = p.taped, f = focalAt(p, board, scale, mm), v = f && solveView({ ...p, f, known: 1 }, board, scale), err = v && !v.bent && v.cam.prior ? focalErr(p, board, scale, mm) : 1;
  if (err > LENS_GUESS) return false; // no lens fits, the sheet is not flat, the corners contradict that lens (mistyped, most likely), or it is no better than a guess
  p.f = f; p.known = 1; p.focalErr = err; return true;
}
// A new print scale: typed distances stay true, so their lenses follow. Without one, back to what the photo itself says: a lens carried over from elsewhere
// was worked out with the old ruler, and the first release wrote a typed distance over f without a trace.
function rescaleShot(shot, scale, err = SCALE_ERR.line, paper) { // paper: the printed sheet it turned out to be
  const sides = [shot, shot.second].filter(Boolean), same = sameScale(scaleOf(shot), scale); if (paper) shot.paper = paper;
  if (shot.scales) { shot.scales[shot.board] = scale; shot.scaleErrs = { ...shot.scaleErrs, [shot.board]: err }; } else { shot.printScale = scale; shot.scaleErr = err; }
  if (same) return; // only better known than before
  for (const p of sides) { delete p.known; delete p.focalErr; p.f = ownLens(p); }
  // A distance that does not fit this scale waits, it is not thrown away: the scale may be the mistake.
  for (const p of sides) if (p.taped && applyTaped(p, scaleOf(shot, p.taped.board))) sides.forEach(q => q !== p && carryLens(p, q));
}
// Photos that got their lens from one whose calibration turns out wrong are put right too. The ratio itself tells them: nobody else has the same long decimal. now = 0: that lens is unknown again.
const lensRatio = p => p.f / across(p), sameRatio = (a, b) => Math.abs(a / b - 1) < 1e-9;
function follow(shots, lens, old, now) { // how many shots changed
  return Object.values(shots).filter(s => { const hit = [s, s.second].filter(q => q?.known === 2 && q.lens === lens && sameRatio(lensRatio(q), old)); for (const q of hit) if (now) q.f = now * across(q); else { delete q.known; q.f = ownLens(q); } if (hit.length) remeasure(s, 'lens'); return hit.length; }).length;
}
const lensToKeep = p => p.lens && p.known === 1 && !(p.focalErr > LENS_SURE) ? lensRatio(p) : 0; // only the in-app camera is sure to be the same lens next time
// change() gives photos of one shot another lens. The profile, all other photos that have their lens from there and the lens kept for the next photo change together or, when the profile
// cannot be saved (another window was faster, no room left), not at all: the screen then opens again with what is stored, or the next save would bring in half of it.
async function recalibrate(pet, shot, change, why = 'lens') {
  const sides = [shot, shot.second].filter(Boolean), was = sides.map(p => ({ known: p.known, ratio: lensRatio(p) })); change();
  const fixes = sides.flatMap((p, i) => (p.lens && was[i].known === 1 && !sameRatio(lensToKeep(p), was[i].ratio) ? [[p.lens, was[i].ratio, lensToKeep(p)]] : [])), all = shots => fixes.reduce((n, f) => n + follow(shots, ...f), 0);
  let n = all(pet.shots); remeasure(shot, why);
  const learnt = sides.map((p, i) => { const moved = !p.known || !sameRatio(lensRatio(p), was[i].ratio), keep = moved && lensToKeep(p); return ['focal-' + p.lens, keep, !keep && p.lens && moved && (was[i].known === 1 || (was[i].known && p.known !== 1)) ? was[i].ratio : 0]; }); // worked out now: by the time this is saved the next change may be on the screen
  await write(pet, pet, photos => { const pets = photos.transaction.objectStore('pets'), r = pets.getAll(); if (fixes.length) r.onsuccess = () => { for (const p of r.result) { const k = p.id !== pet.id && all(p.shots); if (k) { p.rev = (p.rev || 0) + 1; pets.put(p); n += k; } } }; }).catch(e => { pet.rev = NaN; setTimeout(route); throw e; }); // and nothing already waiting behind it is stored from this copy
  for (const [key, keep, old] of learnt) if (keep) setting(key, keep); else if (old && sameRatio(setting(key) || 0, old)) localStorage.removeItem(key);
  return n;
}
// Only the in-app camera names itself; two imported photos may differ in zoom or crop however alike they look.
function carryLens(from, to) { if (from.known && !(from.focalErr > LENS_SURE) && to.known !== 1 && from.lens && from.lens === to.lens) { to.f = lensRatio(from) * across(to); to.known = 2; } }

// Photos and record are stored together, so a photo can never end up under another photo's numbers. files[i]: undefined = keep photo i, null = remove it.
async function commitShot(pet, key, shot, files, draft) { // draft: the waiting photo this shot was made from
  await write(pet, { ...pet, shots: { ...pet.shots, [key]: shot } }, photos => {
    files.forEach((p, i) => { const at = photoKey(pet.id, key, i); if (p) photos.put(p, at); else if (p === null) photos.delete(at); });
    if (draft) photos.delete(draft);
  });
  pet.shots[key] = shot; const to = `#/${pet.id}/${key}`; location.hash === to ? await route() : (location.hash = to);
}
// The saved file is read again at full size; it has to show at least as much of the sheet as the shutter asked for.
const short = (photo, board, need) => board && boardPoints(photo.markers, board).img.length / 4 < need, REDO = 'ภาพที่บันทึกอ่านแผ่น Marker ได้ไม่ครบ จึงยังไม่ได้แทนที่รูปเดิม ถ่ายใหม่อีกครั้ง';
// from the in-app camera: lens, zoom, board = the sheet that passed at the shutter, need = markers wanted in each photo, room = where the animal was framed, draft, paper = the sheet that was in use when the picture was taken: by now it may be another one
const newShot = (pet, key, blobs, source, { lens, zoom, board, need = [1, 1], room, draft, paper = paperCopy(paperNow()) } = {}) => busy('กำลังหา Marker…', async () => {
  const { photo, thumb } = await analyse(blobs[0], source, lens, zoom), second = blobs[1] && (await analyse(blobs[1], source, lens, zoom)).photo, seen = boardsIn(photo.markers).filter(b => !second || boardsIn(second.markers).includes(b));
  if (short(photo, board, need[0]) || (second && short(second, board, need[1]))) throw new Error(REDO);
  const shot = { ...photo, board: board || seen[0] || boardsIn(photo.markers)[0] || null, ...paper, taken: Date.now(), thumb, measures: [], ...(pet.work?.pose && { posture: pet.work.pose }), ...(room && { room }), ...(second && { second }) };
  await commitShot(pet, key, shot, [await pack(blobs[0]), blobs[1] ? await pack(blobs[1]) : null], draft);
});
const onePhoto = ({ second, ...shot }) => ({ ...shot, measures: shot.measures.map(({ a2, b2, ...m }) => ({ ...m, ...(a2 && b2 && { lost: true }) })) }); // the shot without its second photo
const addSecond = (pet, key, blob, source, { lens, zoom, need = 1 } = {}) => busy('กำลังหา Marker…', async () => {
  const { photo } = await analyse(blob, source, lens, zoom), shot = { ...onePhoto(pet.shots[key]), second: photo };
  if (lens && short(photo, shot.board, need)) throw new Error(REDO);
  remeasure(shot, 'second'); await commitShot(pet, key, shot, [undefined, await pack(blob)]);
});

// The camera of the page, on one lens. Asked for "the back camera", Safari gives the one made of all lenses, which goes over to another lens by itself when something is near or the light is poor: the middle of the picture
// and the focal length would then change without a word. Its zoom reaches below 1, that tells it apart; the plain main lens is known by its name, in English or Thai as the phone is set.
// ponytail: another phone language keeps the camera of all lenses, at 1x; add the name here when somebody needs it.
const SHARP = { width: { ideal: 3840 }, height: { ideal: 2160 } }, MAIN_LENS = /^(back camera|กล้องด้านหลัง)$/i, zoomRange = track => track.getCapabilities?.().zoom || {}, changesLens = track => zoomRange(track).min < 1;
async function openCamera() {
  const ask = which => navigator.mediaDevices.getUserMedia({ audio: false, video: { ...which, ...SHARP } }), back = { facingMode: 'environment' }, s = await ask(back); if (!changesLens(s.getVideoTracks()[0])) return s;
  const main = (await navigator.mediaDevices.enumerateDevices()).find(d => d.kind === 'videoinput' && MAIN_LENS.test(d.label.trim())); if (!main) return s;
  s.getTracks().forEach(t => t.stop()); return ask({ deviceId: { exact: main.deviceId } }).catch(() => ask(back));
}
async function liveCamera(pet, key, mode) { // mode: one photo, a pair, or only the second photo
  const view = viewOf(key), video = el('video', { playsInline: true, muted: true, autoplay: true }), over = el('canvas'), msg = el('div', { className: 'msg', role: 'status' }, 'กำลังเปิดกล้อง…'), gauge = el('div', { className: 'gauge' });
  let stream, alive = true, markers = [], up = null, loaded = false, goodUntil = 0, level = null, warn = '', warnUntil = 0, saving = false, draft, draftAt;
  const shot = pet.shots[key], frames = far => guideFor(baseOf(key), pet.size || 'm', far), paper = paperCopy(paperNow()), scale = mode === 'second' ? scaleOf(shot) : paper.printScale, taken = [], need = []; let guide = frames(), track, twice = false, chosen = false, settled = Infinity, room; // room = the animal's rectangle, once photo 1 passed the frame
  let board = mode === 'second' ? shot.board : guide.board, first = mode === 'second' ? solveView(shot, board, scale) : null; // camera of photo 1, once there is one
  // zoom only on one lens, and only 1x or 2x: that is what a phone with 48 million pixels takes from the sensor as it is, anything between is stretched
  const canZoom = () => { const { min, max } = zoomRange(track); return !changesLens(track) && min <= 1 && max >= 2; }, zoomNow = () => (canZoom() && track.getSettings().zoom) || 1;
  const lensName = (w, h) => lensKey({ label: track.label, w, h, zoom: canZoom() ? 1 : track.getSettings?.().zoom });
  const frame = (found, w = video.videoWidth, h = video.videoHeight, zoom = zoomNow()) => ({ w, h, zoom, markers: found, f: focalGuess('live', lensName(w, h)) * across({ w, h, zoom }) });
  async function setZoom(want) { // the frame moves back with 2x, unless photo 1 already says where it is
    if (want !== zoomNow()) { settled = Infinity; await track.applyConstraints({ ...SHARP, zoom: want }).catch(() => {}); if (!alive) return; markers = []; goodUntil = 0; }
    twice = zoomNow() > 1.5; if (!first) guide = frames(twice) || guide; settled = performance.now() + 400; lensButton.textContent = twice ? '2x' : '1x'; lensButton.setAttribute('aria-pressed', twice); // pictures already on their way are still at the old zoom
  }
  function pickZoom() { // 2x when all of it fits, until somebody chooses; both photos of a pair at the same
    const far = frames(true), use = canZoom() && (first || far), { f, w, h, zoom } = frame([]), cam = { f: f / zoom, cx: w / 2, cy: h / 2 }; lensButton.hidden = !use; if (chosen || (first && mode === 'pair')) return;
    const poses = !use ? [] : first ? [target()] : [far.pose, ...(mode === 'pair' ? [swing(far.pose, AWAY * (project(far.pose, cam, [0, 0, 0]).x < cam.cx ? -1 : 1))] : [])], rects = [pageOf(board), animal()]; return setZoom(use && rects[1] && fitsTwice(poses, rects, cam) ? 2 : 1);
  }
  const small = el('canvas'), look = async (picture, w, h) => { // markers in a frame, searched on a small copy of it
    const k = Math.min(1, 1280 / Math.max(w, h)), g = small.getContext('2d', { willReadFrequently: true }); small.width = w * k; small.height = h * k; g.drawImage(picture, 0, 0, small.width, small.height);
    const found = await detect(greyOf(g, small.width, small.height)); return Object.assign(found.map(m => ({ ...m, corners: m.corners.map(p => ({ x: p.x / k, y: p.y / k })) })), { flaw: found.flaw, blur: found.blur || 0 });
  };
  const tellGauge = () => { // how far, how slanted, and how exact the longest line in the animal's frame would come out if the picture were taken now
    const lens = f => ({ ...f, source: 'live', ...(setting('focal-' + lensName(f.w, f.h)) && { known: 2 }) }), seen = solveView(lens(frame(markers)), board, scale), [x, y, w, h] = animal() || []; if (!seen) return (gauge.textContent = ''); const far = `ไกล ${(lensDistance(seen) / 1000).toFixed(2)} ม.`; if (first) return (gauge.textContent = `${far} มุมจากรูปแรก ${apart(first, seen).toFixed(0)}°`);
    const ends = w > h ? [[x, y + h / 2], [x + w, y + h / 2]] : [[x + w / 2, y], [x + w / 2, y + h]], [a, b] = ends.map(p => ({ ...project(seen.pose, seen.cam, [...p, 0]), s: 1 })), m = { a, b, offset: 0 }, clean = solveView(lens(frame(seen.pts.ids.map((id, i) => ({ id, corners: seen.pts.mm.slice(4 * i, 4 * i + 4).map(p => project(seen.pose, seen.cam, [p.x, p.y, 0])) })))), board, scale) || seen; value(m, [{ ...clean, scaleErr: paper.scaleErr }]); // corners as they will be read in the picture itself, not on this small copy
    gauge.textContent = `${far} เอียง ${seen.pose.tilt.toFixed(0)}°` + (w && m.mm ? ` เส้น ${(m.mm / 10).toFixed(0)} ซม. ${mode === 'one' ? '' : 'รูปเดียว'}จะได้ราว ±${(m.margin / 10).toFixed(1)} ซม.` : '');
  };
  const side = () => (first && middle(first.pts.img).x < first.cam.cx ? -1 : 1), target = () => (first ? swing(first.pose, side() * AWAY) : guide.pose), animal = () => (board !== guide.board ? null : mode === 'second' ? shot.room || null : guide.animal);
  const judge = seen => (first ? judgeSecond(target(), side(), first, board, seen, animal()) : judgeFirst(guide, seen, level));
  // iOS only grants motion access from inside the tap, so ask before anything is awaited
  const motion = typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission ? DeviceOrientationEvent.requestPermission().catch(() => {}) : null;
  const onTilt = e => { if (e.beta == null) return; const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180; up = [-Math.cos(b) * Math.sin(g), Math.sin(b), Math.cos(b) * Math.cos(g)]; }; // "up" in phone axes
  const close = () => { alive = false; stream?.getTracks().forEach(t => t.stop()); removeEventListener('deviceorientation', onTilt); removeEventListener('hashchange', close); box.remove(); };
  async function leave() { close(); if (!taken.length) return; await draft; const to = `#/${pet.id}`; location.hash === to ? route() : (location.hash = to); } // the profile offers photo 1 again
  async function take(strict) { // strict = the green shutter: the picture itself has to pass, not the preview frame before it
    if (saving || !video.videoWidth) return; saving = true;
    const again = text => { warn = text; warnUntil = performance.now() + 2500; }, w = video.videoWidth, h = video.videoHeight, zoom = zoomNow(); let c, found;
    try {
      const still = (q, f) => { // how crisp the picture is where the animal should be: that moves while the sheet does not
        const s = animal() && solveView(frame(f, w, h, zoom), board, scale); if (!s) return 0; const at = outline(s.pose, s.cam, animal()), [l, t, r, b] = [Math.min(...at.map(p => p.x)), Math.min(...at.map(p => p.y)), Math.max(...at.map(p => p.x)), Math.max(...at.map(p => p.y))].map((v, i) => Math.round(Math.max(0, Math.min(i % 2 ? h : w, v)))); if (r - l < 50 || b - t < 50) return 0;
        const cut = el('canvas', { width: r - l, height: b - t }), g = cut.getContext('2d', { willReadFrequently: true }); g.drawImage(q, -l, -t); const v = crispness(greyOf(g, r - l, b - t)); cut.width = 0; return v; };
      for (let i = 0, crisp = 0; i < (!strict ? 1 : baseOf(key) === 'front' ? 5 : 3); i++) { // hands shake and eyes wander: of three frames, five of a face, the one with the sharpest sheet, and where that is much the same the crispest animal
        const q = el('canvas', { width: w, height: h }); q.getContext('2d').drawImage(video, 0, 0); const f = await look(q, w, h), v = strict ? still(q, f) : 0, same = c && f.length === found.length, better = !c || f.length > found.length || (same && (v && crisp && f.blur < 1.25 * found.blur + 0.2 && found.blur < 1.25 * f.blur + 0.2 ? v > crisp : f.blur < found.blur)), out = better ? c : q; if (better) { c = q; found = f; crisp = v; } if (out) out.width = 0;
      }
      const on = mode === 'pair' && !first && !boardsIn(found).includes(board) ? boardsIn(found)[0] : board, seen = on ? solveView(frame(found, w, h, zoom), on, scale) : null, lens = lensName(w, h);
      if (mode !== 'one' && !seen) return again('ภาพที่เพิ่งกดไม่เห็นแผ่น Marker กดถ่ายอีกครั้ง');
      const verdict = strict && judge(on === board ? seen : null); if (strict && !verdict.ok) return again('ภาพขยับตอนกด ' + verdict.text);
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.95)); if (!alive) return; if (!blob) throw new Error('หน่วยความจำไม่พอ ปิดแอปอื่นแล้วลองใหม่');
      taken.push(blob); need.push(strict ? enough(on) : 1);
      if (mode === 'pair' && taken.length < 2) {
        board = on; first = seen; goodUntil = 0; draftAt = newDraft(pet.id, key); if (strict) room = guide.animal;
        draft = pack(blob).then(p => store('photos', 'readwrite', s => s.put({ ...p, lens, zoom, room, board, need, paper }, draftAt))).catch(e => tell('เก็บรูปแรกไว้ชั่วคราวไม่ได้', `${e.message} อย่าเพิ่งปิดกล้องจนกว่าจะถ่ายรูปที่ 2`));
        return;
      }
      if (mode === 'one' && strict) room = guide.animal;
      await draft; close(); mode === 'second' ? addSecond(pet, key, blob, 'live', { lens, zoom, need: need[0] }) : newShot(pet, key, taken, 'live', { lens, zoom, board: mode === 'pair' || strict ? on : undefined, need, room, draft: draftAt, paper });
    } catch (e) { if (alive) tell('ถ่ายรูปไม่สำเร็จ', e.message); } finally { if (c) c.width = 0; saving = false; }
  }
  const shutter = el('button', { type: 'button', className: 'shutter', 'aria-label': 'ถ่ายรูป', disabled: true, onclick: () => take(true) }), force = button('ถ่ายเลย', () => take(false), 'quiet'); force.disabled = true;
  const lensButton = el('button', { type: 'button', className: 'lens', hidden: true, 'aria-label': 'ซูม 2 เท่า', onclick: () => { chosen = true; setZoom(twice ? 1 : 2); } }, '1x');
  const box = el('div', { className: 'cam' }, video, over, msg, gauge, lensButton, el('div', { className: 'bar' }, button('ปิด', leave, 'quiet'), shutter, force));
  document.body.append(box); addEventListener('hashchange', close);
  try {
    stream = await openCamera();
    if (!alive) return stream.getTracks().forEach(t => t.stop());
    track = stream.getVideoTracks()[0]; video.onresize = pickZoom; video.srcObject = stream; await video.play(); await pickZoom(); // again whenever the picture changes its shape, because the phone was turned
  } catch (e) { close(); return tell('เปิดกล้องไม่ได้', e.name === 'NotAllowedError' ? `อนุญาตกล้องในการตั้งค่า ${BROWSER} ของเว็บนี้ หรือใช้ปุ่ม “ใช้${CAMERA}หรือเลือกรูป” แทน` : `ใช้ปุ่ม “ใช้${CAMERA}หรือเลือกรูป” แทน`); }
  await motion; addEventListener('deviceorientation', onTilt);

  (async () => { // look for markers a few times a second
    while (alive) {
      if (!video.videoWidth) { await new Promise(r => setTimeout(r, 100)); continue; }
      try { markers = await look(video, video.videoWidth, video.videoHeight); loaded = true; tellGauge(); }
      catch (e) { alive && tell('ตรวจ Marker ไม่ได้', e.message); return; }
      await new Promise(r => setTimeout(r, 120));
    }
  })();

  const deg = v => Math.asin(Math.max(-1, Math.min(1, v))) * 180 / Math.PI;
  (function draw() {
    if (!alive) return;
    requestAnimationFrame(draw);
    const W = over.clientWidth, H = over.clientHeight, dpr = devicePixelRatio, g = over.getContext('2d'); if (!video.videoWidth) return;
    if (over.width !== Math.round(W * dpr) || over.height !== Math.round(H * dpr)) { over.width = Math.round(W * dpr); over.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const live = frame(markers), cam = { f: live.f, cx: live.w / 2, cy: live.h / 2 }, k = Math.min(W / live.w, H / live.h), ox = (W - live.w * k) / 2, oy = (H - live.h * k) / 2, S = p => ({ x: ox + p.x * k, y: oy + p.y * k });

    // how far off level: straight down for the top view, horizontal for the rest
    let roll = 0, pitch = 0, bubble; level = null;
    if (up && view.flat) { const t = (screen.orientation?.angle || 0) * Math.PI / 180, x = deg(up[0]), y = deg(up[1]); level = Math.hypot(x, y); bubble = [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)]; }
    else if (up) { const a = Math.atan2(up[0], up[1]) * 180 / Math.PI; roll = a - Math.round(a / 90) * 90; pitch = deg(up[2]); level = Math.max(Math.abs(roll), Math.abs(pitch)); }

    const seen = solveView(live, board, scale), verdict = performance.now() < settled ? { ok: false, text: 'กำลังซูม…' } : loaded ? (markers.flaw && seen ? { ok: false, text: ROUGH[markers.flaw][0] + ' ' + { blur: 'ถือให้นิ่งหรือเข้าใกล้ขึ้น', dark: 'เพิ่มแสง', bright: 'หันแผ่นหลบแสง' }[markers.flaw] } : judge(seen)) : { ok: false, text: 'กำลังโหลดตัวตรวจ Marker…' };
    if (verdict.ok) goodUntil = performance.now() + 500; // a missed frame should not snatch the button away
    const ready = performance.now() < goodUntil;
    drawGuide(g, S, [ox, oy, live.w * k, live.h * k], { view: baseOf(key), pose: mode === 'second' ? pet.shots[key].posture : pet.work?.pose, verdict: { ...verdict, ok: ready }, sheet: outline(target(), cam, pageOf(board)),
      animal: animal() && outline(target(), cam, animal()), label: guide.label, sheetLabel: 'แผ่น Marker ตรงนี้' });

    g.lineWidth = 3; g.strokeStyle = '#FFCE3A';
    for (const m of markers) { g.beginPath(); m.corners.forEach(p => { const s = S(p); g.lineTo(s.x, s.y); }); g.closePath(); g.stroke(); }
    if (level > 1.5 && !first) { // only while it needs correcting
      const cx = W / 2, cy = H / 2; g.strokeStyle = g.fillStyle = '#FFCE3A'; g.lineWidth = 3;
      if (bubble) { const r = Math.min(1, 20 / level) * 5; g.beginPath(); g.arc(cx, cy, 26, 0, 7); g.stroke(); g.beginPath(); g.arc(cx + bubble[0] * r, cy - bubble[1] * r, 12, 0, 7); g.fill(); }
      else {
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 78, cy); g.lineTo(cx + s * 110, cy); g.stroke(); }
        g.save(); g.translate(cx, cy - Math.max(-90, Math.min(90, pitch * 5))); g.rotate(roll * Math.PI / 180); g.beginPath(); g.moveTo(-70, 0); g.lineTo(70, 0); g.stroke(); g.restore();
      }
    }
    const warning = saving ? 'กำลังตรวจภาพที่ถ่าย…' : performance.now() < warnUntil ? warn : '', text = (mode === 'one' ? '' : first ? 'รูปที่ 2: ' : 'รูปที่ 1: ') + (warning || verdict.text);
    if (msg.textContent !== text) msg.textContent = text; msg.classList.toggle('good', ready && !warning);
    lensButton.disabled = saving || settled === Infinity || (first && mode === 'pair'); shutter.disabled = saving || !ready; force.disabled = saving || performance.now() < settled || (mode === 'one' ? !loaded : first ? !seen : !boardsIn(markers).length); // two photos are useless without a sheet in both
  })();
}

// ---------- measuring ----------
// Two photos and an animal that moved in between: which part of it did, and what is still good. Said from the lines themselves: spots that do not meet have moved.
const UPRIGHT = ['side.noseTop', 'side.breast', 'side.height', 'side.tips', 'side.chin', 'side.withers', 'side.rump', 'side.hock'], partOf = code => (!code ? null : /^front\.|^side\.(head|face|brow|ear|muzzle|noseTop)/.test(code) ? 'หัว' : /tail/i.test(code) ? 'หาง' : /leg|hock|paw/i.test(code) ? 'ขา' : 'ลำตัว');
function whoMoved(measures) {
  const parts = list => [...new Set(list.map(m => partOf(m.code)).filter(Boolean))], moved = parts(measures.filter(m => m.bad === 'gap')), still = parts(measures.filter(m => m.stereo && !m.bad)).filter(p => !moved.includes(p));
  return moved.length && still.length ? el('p', { className: 'note' }, `ระหว่างสองรูป ${moved.join(' และ')}ขยับ แต่${still.join(' และ')}นิ่ง ค่าของ${still.join(' และ')}ใช้ได้ ส่วน${moved.join(' และ')}ให้กด “กลับไปใช้รูปเดียว” ที่เส้นนั้น หรือถ่ายรูปที่ 2 ใหม่`) : '';
}
async function measureScreen(id, key) { // here is read before the first wait: whoever has gone on to another page by the time this one is ready stays there
  const here = location.hash; await written(); let got; await store(BOTH, 'readonly', (pets, photos) => { got = [pets.get(id), ...[0, 1].map(i => photos.get(photoKey(id, key, i)))]; }); // one look, so record and photos belong together
  if (location.hash !== here) return; const pet = fromStore(got[0].result); const shot = pet?.shots[key], blobs = shot && [unpack(got[1].result), shot.second && unpack(got[2].result)];
  if (!shot) return (location.hash = pet ? '/' + id : '');
  const all = roundsOf(pet, baseOf(key)), rounds = () => (all.length > 1 ? [...all.map(k => el('button', { type: 'button', className: k === key ? 'main' : '', 'aria-pressed': String(k === key), onclick: () => (location.hash = `/${id}/${k}`) }, `รอบที่ ${roundOf(k)}`)), button('ลบรอบนี้', dropRound, 'danger')] : []); // also when this round cannot be opened or read: the others are reached from here only
  if (!blobs[0]) return show(el('header', { className: 'mat' }, button('‹ กลับ', () => (location.hash = '/' + id), 'quiet'), el('h1', {}, nameOf(key))), el('main', { className: 'wrap' }, el('div', { className: 'chips' }, rounds()), el('p', { className: 'note bad' }, 'รูปนี้หายจากเครื่อง ค่าที่วัดไว้ยังดูได้ในหน้าโปรไฟล์ ถ้าถ่ายใหม่ ค่าเดิมในมุมนี้จะถูกแทนที่'), button('ถ่ายใหม่', () => capture(pet, key), 'main')));
  let photo = await busy('กำลังเปิดรูป…', () => photoCanvas(blobs[0]));
  if (!photo || location.hash !== here) return;
  const view = viewOf(key), sides = [shot, shot.second].filter(Boolean);
  const cv = el('canvas', { className: 'view mat', tabIndex: 0, 'aria-label': 'รูปและสายวัด ลากปลายสายเพื่อย้ายจุด ใช้ปุ่มลูกศรขยับทีละพิกเซล' }), list = el('div'), info = el('div', { className: 'stack' });
  // pic = photo on screen (0 or 1), cur = its record, V = camera solution per photo (null when the reference board is not in it)
  let pic = 0, cur = shot, V = [], sel = 0, end = 'b', z = 0, tx = 0, ty = 0, W = 0, Hh = 0, drag = null, queued = false, flipping = false, held = false; // held = the magnifier stays up after the finger is gone
  const trail = [], forget = m => trail.splice(0, trail.length, ...trail.filter(t => t.m !== m)); // every move of a spot, to step back: { m, key, pic, was }, was = undefined when it had not been marked yet
  const solid = new WeakMap(), save = () => savePet(pet); let more1 = false; // the fold with the other lines

  function compute() {
    V = solveShot(shot);
    shot.measures.forEach(update);
  }
  function update(m) {
    const r3 = value(m, V); r3 ? solid.set(m, r3) : solid.delete(m);
    if (m.out?.isConnected) { m.out.replaceChildren(...valueNodes(m)); m.more.hidden = !m.parts; m.more.lastChild.replaceChildren(...budget(m)); }
  }
  const budget = m => (m.parts ? [el('ul', { className: 'steps' }, Object.entries(m.parts).filter(([, v]) => v >= 0.05).sort((a, b) => b[1] - a[1]).map(([k, v]) => el('li', {}, `${{ offset: 'ระยะเหลื่อมที่อาจผิด', lens: 'ค่าเลนส์', spots: 'การวางจุด', sheet: 'การอ่านแผ่น Marker', print: 'ขนาดแผ่นที่พิมพ์' }[k]} ${v.toFixed(1)} มม.`))), el('small', {}, 'แต่ละส่วนไม่ได้ผิดไปทางเดียวกันทั้งหมด ค่า ± รวมจึงไม่เท่ากับผลบวก')] : []);
  const valueNodes = m => (m.mm == null ? [{ second: 'ขาดรูปที่ 2', ends: 'ยังไม่ครบ', sheet: 'แผ่นงอ', moved: 'รอยืนยันระยะเหลื่อม', lens: 'รอระยะกล้อง', offset: 'เหลื่อมเกินไป', weak: 'แผ่นเล็กไป', gap: 'จุดไม่ตรงกัน', angle: 'มุมใกล้กันไป' }[m.bad] || 'วัดไม่ได้'] : [lengthText(m.mm), el('small', {}, ` ±${spreadText(m)} มม.`), el('span', { className: 'lv ' + m.level }, LEVEL[m.level])]);

  // --- endpoints in the photo on screen: a/b in photo 1, a2/b2 in photo 2 ---
  const name = e => (pic ? e + '2' : e);
  const inside = p => ({ ...p, x: Math.max(0, Math.min(cur.w, p.x)), y: Math.max(0, Math.min(cur.h, p.y)) });
  // Not marked in photo 2 yet: start where the spot would be if it lay on the marker plane (plus any offset).
  const placed = (m, e) => !!m[name(e)] && !m[name(e)].auto;
  const depth = (m, e) => { const o = e === 'b' ? offsetB(m) : m.offset; return o > MOST_OFFSET * Math.min(...V.map(v => v?.pose.distance ?? Infinity)) ? 0 : o; };
  const spot = (m, e) => m[name(e)] || inside(apply(shiftPlane(V[1].H, V[1].cam, depth(m, e)), apply(invert(shiftPlane(V[0].H, V[0].cam, depth(m, e))), m[e])));
  // The other photo's line of sight through this spot. The same spot must lie on it here, whatever its depth.
  function guide(m, e) {
    const o = V[1 - pic], n = V[pic], p = pic ? m[e] : m[e + '2']; if (!o || !n || !p) return null;
    const d = sight(o.pose, o.cam, p), s = -o.pose.eye[2] / d[2];
    return [0.6, 1.3].map(k => project(n.pose, n.cam, o.pose.eye.map((v, i) => v + d[i] * s * k)));
  }

  // --- canvas ---
  const S = p => ({ x: p.x * z + tx, y: p.y * z + ty });
  const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); } };
  function clampView() {
    const fit = Math.min(W / cur.w, Hh / cur.h); z = Math.max(fit, Math.min(10, z));
    const w = cur.w * z, h = cur.h * z, lim = (t, size, room) => (size <= room ? (room - size) / 2 : Math.min(room / 2, Math.max(room / 2 - size, t)));
    tx = lim(tx, w, W); ty = lim(ty, h, Hh);
  }
  function along(m) { // fraction 0..1 of the real length -> photo position
    const r = solid.get(m); if (r) return t => project(V[pic].pose, V[pic].cam, r.a.map((v, i) => v + (r.b[i] - v) * t));
    const G = t => shiftPlane(V[pic].H, V[pic].cam, m.offset + (offsetB(m) - m.offset) * t), p = apply(invert(G(0)), spot(m, 'a')), q = apply(invert(G(1)), spot(m, 'b'));
    return t => apply(G(t), { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
  }
  function tape(g, m, on) { // a tailor's tape laid along A-B; its edge is the exact line, its ticks are real millimetres
    const a = S(spot(m, 'a')), b = S(spot(m, 'b')), L = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, side = Math.abs(ux) > Math.abs(uy) ? Math.sign(ux) : -Math.sign(uy), nx = -uy * side, ny = ux * side, wide = on ? 14 : 6;
    if (on) for (const e of ['a', 'b']) { const l = guide(m, e); if (l) sightLine(g, l.map(S)); }
    g.fillStyle = on ? '#FFCE3A' : '#FFCE3ACC'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(b.x + nx * wide, b.y + ny * wide); g.lineTo(a.x + nx * wide, a.y + ny * wide); g.fill();
    g.strokeStyle = '#14211D'; g.lineWidth = 1; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y);
    if (on && m.mm) {
      const at = along(m), step = [1, 5, 10, 50, 100].find(s => L * s / m.mm >= 5) || 500;
      for (let i = 1, d; (d = i * step) < m.mm && i < 400; i++) { const s = S(at(d / m.mm)), len = i % 10 === 0 ? 14 : i % 5 === 0 ? 9 : 5; g.moveTo(s.x, s.y); g.lineTo(s.x + nx * len, s.y + ny * len); }
    }
    g.stroke();
    for (const [e, p] of [['a', a], ['b', b]]) {
      const set = placed(m, e), r = on ? 13 : 7; // dashed ring = still to be marked in this photo
      g.lineWidth = 4; g.strokeStyle = '#14211D'; ring(g, p, r); g.lineWidth = 2; g.strokeStyle = on && set ? '#FFCE3A' : '#fff'; g.setLineDash(set ? [] : [5, 4]); ring(g, p, r); g.setLineDash([]);
      g.fillStyle = '#B3261E'; g.beginPath(); g.arc(p.x, p.y, 1.8, 0, 7); g.fill();
      if (on) { g.strokeStyle = '#14211D'; g.font = '600 15px Bai,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 4; const t = e.toUpperCase(), way = e === 'a' ? -25 : 25, x = p.x + ux * way, y = p.y + uy * way; g.strokeText(t, x, y); g.fillStyle = e === end ? '#FFCE3A' : '#fff'; g.fillText(t, x, y); g.textAlign = 'left'; } // the end the arrow buttons move is yellow
    }
  }
  function numbers(g) { // the selected one where it belongs, the others above or below whatever is there already
    const taken = [], now = shot.measures[sel]; for (const m of [...shot.measures].sort((a, b) => (b === now) - (a === now))) if (m.mm != null) {
      const on = m === now, a = S(spot(m, 'a')), b = S(spot(m, 'b')); if (!on && (Math.abs(a.x + b.x - W) > W || Math.abs(a.y + b.y - Hh) > Hh)) continue; // its middle is out of sight
      const L = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, side = Math.abs(ux) > Math.abs(uy) ? Math.sign(ux) : -Math.sign(uy), nx = -uy * side, ny = ux * side;
      const t = lengthText(m.mm) + (on ? ' มม.' : ''); g.font = `600 ${on ? 17 : 13}px Bai,sans-serif`; const w = g.measureText(t).width + 12, h = on ? 26 : 20;
      const x = Math.max(4, Math.min(W - w - 4, (a.x + b.x) / 2 - nx * (h / 2 + 8 + Math.abs(nx) * w / 2) - w / 2)), home = Math.max(4, Math.min(Hh - h - 4, (a.y + b.y) / 2 - ny * (h / 2 + 8) - h / 2)), free = y => y >= 4 && y + h <= Hh - 4 && taken.every(([p, q, v, k]) => x + w + 3 < p || p + v + 3 < x || y + h + 3 < q || q + k + 3 < y), y = [0, ...Array.from({ length: 30 }, (_, i) => [-4 * i - 4, 4 * i + 4]).flat()].map(d => home + d).find(free) ?? home; taken.push([x, y, w, h]);
      g.fillStyle = '#14211D'; g.fillRect(x, y, w, h); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(t, x + 6, y + h / 2 + 1);
    }
  }
  const ring = (g, p, r) => { g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.stroke(); };
  function sightLine(g, [p, q]) { for (const [c, w] of [['#14211D', 3], ['#fff', 1.5]]) { g.strokeStyle = c; g.lineWidth = w; g.setLineDash([7, 5]); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); } g.setLineDash([]); }
  function draw() {
    const dpr = devicePixelRatio, g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, Hh);
    g.imageSmoothingEnabled = z < 3; g.drawImage(photo, tx, ty, cur.w * z, cur.h * z);
    pad.hidden = !V[0] || !V[pic] || !shot.measures[sel]; [...pad.children].forEach(b => b.dataset.end ? b.setAttribute('aria-pressed', String(b.dataset.end === end)) : b.dataset.back && (b.disabled = !trail.length));
    g.lineWidth = 2;
    for (const m of cur.markers) { g.strokeStyle = MARKERS[m.id].board === shot.board ? '#FFCE3A' : '#fff'; g.beginPath(); m.corners.forEach(p => { const s = S(p); g.lineTo(s.x, s.y); }); g.closePath(); g.stroke(); }
    if (!V[0] || !V[pic]) return;
    shot.measures.forEach((m, i) => i !== sel && tape(g, m, false)); if (shot.measures[sel]) tape(g, shot.measures[sel], true); numbers(g);
    if (hint) { const s = S(hint.to); g.strokeStyle = '#14211D'; g.lineWidth = 4; ring(g, s, 6); g.strokeStyle = '#7CE0A3'; g.lineWidth = 2; ring(g, s, 6); }
    const near1 = drag?.m ? drag : held && !drag && shot.measures[sel] ? { m: shot.measures[sel], end } : null;
    if (near1) { // magnifier, on the side away from the finger
      const p = spot(near1.m, near1.end), s = S(p), R = 62, k = Math.max(z * 4, 1.5), cx = s.x < W / 2 ? W - R - 10 : R + 10, cy = R + 10, near = q => ({ x: cx + (q.x - p.x) * k, y: cy + (q.y - p.y) * k });
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fillStyle = '#0E4A3C'; g.fill(); g.clip(); g.imageSmoothingEnabled = k < 3; g.drawImage(photo, cx - p.x * k, cy - p.y * k, cur.w * k, cur.h * k);
      const l = guide(near1.m, near1.end); if (l) sightLine(g, l.map(near));
      const o = near(spot(near1.m, near1.end === 'a' ? 'b' : 'a')); g.strokeStyle = '#FFCE3A'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(o.x, o.y); g.stroke();
      g.strokeStyle = '#B3261E'; g.beginPath(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(cx + dx * 4, cy + dy * 4); g.lineTo(cx + dx * 22, cy + dy * 22); } g.stroke(); g.restore();
      if (hint?.m === near1.m && hint.e === near1.end) { const h = near(hint.to); g.strokeStyle = '#7CE0A3'; g.lineWidth = 2; ring(g, h, 6); }
      g.lineWidth = 3; g.strokeStyle = '#fff'; ring(g, { x: cx, y: cy }, R);
    }
  }
  const touches = new Map(), at = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  function grab(p) { // selected tape first, then the rest
    if (!V[0] || !V[pic]) return;
    const order = [sel, ...shot.measures.keys()].filter((v, i, a) => shot.measures[v] && a.indexOf(v) === i);
    for (const i of order) for (const e of ['a', 'b']) { const m = shot.measures[i], s = S(spot(m, e)), d = Math.hypot(s.x - p.x, s.y - p.y), o = S(spot(m, e === 'a' ? 'b' : 'a')); if (d < 30 && d <= Math.hypot(o.x - p.x, o.y - p.y)) return { i, end: e, m }; }
  }
  const dropped = () => { const { m, end: q, was } = drag, key = name(q); if (m[key] !== was) trail.push({ m, key, pic, was }); held = true; save(); rows(); offer(m, q); };
  // After a drag: is there one clear edge close by? It is only shown. The spot stays where the person put it until they press the button.
  let hint = null; const tip = el('div', { className: 'tip', role: 'status', hidden: true });
  const say = (...what) => { tip.replaceChildren(...what.filter(Boolean)); tip.hidden = false; }, hush = () => { hint = null; tip.hidden = true; redraw(); };
  const take = (m, e, to) => { const key = name(e); trail.push({ m, key, pic, was: m[key] }); m[key] = to; hush(); held = true; update(m); save(); rows(); };
  const greys = []; // the photos as brightness, kept for comparing spots: a fourth of what a photo on the screen takes
  const grey = () => (greys[pic] ??= greyOf(photo.getContext('2d'), cur.w, cur.h));
  function peek(n, p) { // what lies around a spot in photo n
    const R = 32, g = greys[n], c = el('canvas', { width: 2 * R, height: 2 * R, role: 'img', 'aria-label': `จุดในรูปที่ ${n + 1}` }), d = new ImageData(2 * R, 2 * R), x0 = Math.round(p.x) - R, y0 = Math.round(p.y) - R; for (let i = 0; i < 4 * R * R; i++) { const x = x0 + i % (2 * R), y = y0 + Math.floor(i / (2 * R)), v = x < 0 || y < 0 || x >= g.width || y >= g.height ? 0 : g.data[y * g.width + x]; d.data.set([v, v, v, 255], 4 * i); }
    const q = c.getContext('2d'); q.putImageData(d, 0, 0); q.strokeStyle = '#FFCE3A'; q.lineWidth = 1; for (const [a, b, u, v] of [[R, R - 14, R, R - 4], [R, R + 4, R, R + 14], [R - 14, R, R - 4, R], [R + 4, R, R + 14, R]]) { q.beginPath(); q.moveTo(a, b); q.lineTo(u, v); q.stroke(); } return el('figure', {}, c, el('figcaption', {}, `รูปที่ ${n + 1}`));
  }
  // Photo 2: is this the spot of photo 1? The app says so only when it is sure; otherwise the person compares the two.
  const find = (m, e) => (greys[0] && V[0] && V[1] && !m[e].auto ? (grey(), sameSpot(reader(greys[0]), reader(greys[1]), V[0], V[1], m[e])) : null);
  function compare(m, e) {
    const p = m[e + '2'], q = find(m, e), like = [m[e].x, m[e].y], far = q && Math.hypot(q.x - p.x, q.y - p.y), eye = () => say(el('div', { className: 'pair' }, peek(0, m[e]), peek(1, p)), el('span', {}, `ปลาย ${e.toUpperCase()} ชี้จุดเดียวกันไหม`), button('จุดเดียวกัน', () => { p.like = like; hush(); update(m); save(); rows(); }, 'main'), button('ยังไม่ตรง', hush));
    if (!greys[0]) return; if (q && far <= 3) { p.like = like; update(m); save(); rows(); return say(el('span', {}, `ปลาย ${e.toUpperCase()} ตรงกับรูปแรก`)); } if (!q) return eye();
    hint = { m, e, to: { ...inside({ ...q, s: 1 }), like } }; say(el('span', {}, `จุดที่เหมือนรูปแรกอยู่ห่างไป ${far.toFixed(0)} พิกเซล`), button('ใช้จุดนั้น', () => take(m, e, hint.to), 'main'), button('ไม่ใช้', () => { hint = null; eye(); redraw(); })); redraw();
  }
  function seek(m) { // the ends still to be marked in photo 2, one after the other
    const e = ['a', 'b'].find(e => !placed(m, e)); if (!e) return hush(); const q = find(m, e); end = e; if (!q) { hint = null; redraw(); return say(el('span', {}, `ยังบอกไม่ได้แน่ชัดว่าปลาย ${e.toUpperCase()} อยู่ตรงไหน ลากไปที่จุดเดิมบนเส้นประเอง`)); }
    hint = { m, e, to: { ...inside({ ...q, s: 1 }), like: [m[e].x, m[e].y] } }; z = Math.max(z, 2 * Math.min(W / cur.w, Hh / cur.h)); tx = W / 2 - q.x * z; ty = Hh / 2 - q.y * z; clampView(); say(el('div', { className: 'pair' }, peek(0, m[e]), peek(1, q)), el('span', {}, `ปลาย ${e.toUpperCase()} อยู่ที่วงสีเขียวใช่ไหม`), button('ใช่', () => { take(m, e, hint.to); seek(m); }, 'main'), button('ไม่ใช่', hush)); redraw();
  }
  function offer(m, e) {
    const p = m?.[name(e)]; hint = null; tip.hidden = true; if (!p || !placed(m, e)) return; if (pic) return compare(m, e);
    const r = Math.max(5, Math.min(14, Math.round(6 * p.s))), R = r + 12, x = Math.round(p.x) - R, y = Math.round(p.y) - R, near = suggestEdge({ data: toGrey(photo.getContext('2d').getImageData(x, y, 2 * R, 2 * R).data), width: 2 * R, height: 2 * R }, { x: p.x - x, y: p.y - y }, r); if (!near) return;
    const to = inside({ x: near.x + x, y: near.y + y, s: 1 }), far = Math.hypot(to.x - p.x, to.y - p.y); if (far < 0.7) return;
    hint = { m, e, to }; say(el('span', {}, `เห็นขอบชัดห่างไป ${far.toFixed(1)} พิกเซล`), button('ใช้ขอบนี้', () => take(m, e, to), 'main'), button('ไม่ใช้', hush));
  }
  // One press = one pixel of the photo, whatever the zoom. s = 1: the magnifier is up and shows each pixel.
  function nudge(dx, dy) {
    const m = shot.measures[sel], key = name(end); if (!m || !V[pic] || flipping || drag) return;
    const p = spot(m, end); hint = null; tip.hidden = true; trail.push({ m, key, pic, was: m[key] }); m[key] = inside({ x: p.x + dx, y: p.y + dy, s: 1 }); held = true; update(m); save(); rows(); redraw();
  }
  async function back() { // a spot that had only been suggested becomes a suggestion again
    const t = trail.at(-1); if (!t || flipping || drag) return; if (t.pic !== pic) { await flip(t.pic); if (t.pic !== pic) return; }
    hint = null; tip.hidden = true; trail.pop(); t.was ? (t.m[t.key] = t.was) : delete t.m[t.key]; sel = shot.measures.indexOf(t.m); end = t.key[0]; held = true; update(t.m); save(); rows(); redraw();
  }
  const pick = e => { end = e; held = true; redraw(); }, pad = el('div', { className: 'pad', role: 'group', 'aria-label': 'ขยับปลายสายทีละพิกเซล', hidden: true },
    ['a', 'b'].map(e => el('button', { type: 'button', 'data-end': e, 'aria-label': `เลือกปลาย ${e.toUpperCase()}`, onclick: () => pick(e) }, e.toUpperCase())),
    [['←', 'ซ้าย', -1, 0], ['↑', 'ขึ้น', 0, -1], ['↓', 'ลง', 0, 1], ['→', 'ขวา', 1, 0]].map(([t, way, x, y]) => el('button', { type: 'button', 'aria-label': `ขยับ${way} 1 พิกเซล`, onclick: () => nudge(x, y) }, t)),
    el('button', { type: 'button', 'data-back': 1, 'aria-label': 'ย้อนตำแหน่งล่าสุด', onclick: back }, '↶'));
  // The first finger of a pinch, or a touch the system took over, must not leave a spot moved or accepted. Only a real drag counts when a second finger lands.
  function settle(e) { const { m, end: q, was, since, far } = drag; if (e.type !== 'pointercancel' && far > 8 && e.timeStamp - since > 300) return dropped(); was ? (m[name(q)] = was) : delete m[name(q)]; update(m); }
  cv.onpointerdown = e => {
    if (flipping) return; hint = null; tip.hidden = true;
    if (document.activeElement !== cv) document.activeElement?.blur(); // a name still being typed is saved before the list is drawn again
    cv.setPointerCapture(e.pointerId); const p = at(e); touches.set(e.pointerId, p);
    if (touches.size === 1) {
      const h = grab(p);
      if (h) {
        const s = S(spot(h.m, h.end)); drag = { ...h, dx: s.x - p.x, dy: s.y - p.y, was: h.m[name(h.end)], since: e.timeStamp, from: p, far: 0 }; end = h.end;
        if (h.i !== sel) { sel = h.i; rows(); }
      } else { drag = { pan: true }; held = false; }
    } else { if (drag?.m) settle(e); drag = { pinch: true }; }
    redraw();
  };
  cv.onpointermove = e => {
    const old = touches.get(e.pointerId); if (!old) return;
    const p = at(e);
    if (drag?.pinch && touches.size === 2) {
      const [o] = [...touches].filter(([k]) => k !== e.pointerId).map(([, v]) => v), k = Math.hypot(p.x - o.x, p.y - o.y) / (Math.hypot(old.x - o.x, old.y - o.y) || 1);
      zoom(k, { x: (old.x + o.x) / 2, y: (old.y + o.y) / 2 }, { x: (p.x + o.x) / 2, y: (p.y + o.y) / 2 });
    } else if (drag?.pan) { tx += p.x - old.x; ty += p.y - old.y; clampView(); }
    else if (drag?.m) { drag.far = Math.max(drag.far, Math.hypot(p.x - drag.from.x, p.y - drag.from.y)); moveTo(drag.m, drag.end, (p.x + drag.dx - tx) / z, (p.y + drag.dy - ty) / z); }
    touches.set(e.pointerId, p); redraw();
  };
  cv.onpointerup = cv.onpointercancel = e => {
    touches.delete(e.pointerId);
    if (drag?.m && e.type === 'pointercancel') settle(e);
    else if (drag?.m) { const { m, end: q } = drag; if (!placed(m, q)) { const p = spot(m, q); moveTo(m, q, p.x, p.y); } dropped(); } // tapping a suggested spot accepts it
    drag = touches.size ? { pan: true } : null; redraw();
  };
  function moveTo(m, e, x, y) { m[name(e)] = inside({ x, y, s: Math.max(1, 1 / z) }); update(m); } // s: photo pixels one screen pixel covered when placed
  function zoom(k, from, to = from) { const before = z, ix = (from.x - tx) / z, iy = (from.y - ty) / z; z = Math.max(Math.min(W / cur.w, Hh / cur.h), Math.min(10, before * k)); tx = to.x - ix * z; ty = to.y - iy * z; clampView(); }
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY / 400), at(e)); redraw(); }, { passive: false });
  cv.onkeydown = e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], m = shot.measures[sel]; if (!d || !m || !V[pic]) return; e.preventDefault(); nudge(...d); };

  async function flip(to) { // one photo in memory at a time; keep looking at the same place on the marker plane
    if (flipping || to === pic || !blobs[to]) return;
    flipping = true; hint = null; tip.hidden = true;
    try {
      const mid = V[0] && V[1] && apply(invert(V[pic].H), { x: (W / 2 - tx) / z, y: (Hh / 2 - ty) / z });
      if (V[0] && V[1]) grey(); const small = el('canvas', { width: Math.round(cur.w / 4), height: Math.round(cur.h / 4) }); small.getContext('2d').drawImage(photo, 0, 0, small.width, small.height); photo.width = 0; photo = small; // stands in while the other one is opened: two of full size at once are too much for an older iPhone
      photo = await photoCanvas(blobs[to]).catch(async e => { photo = await photoCanvas(blobs[pic]); throw e; }); small.width = 0; z *= cur.w / sides[to].w; pic = to; cur = sides[to]; touches.clear(); drag = null; held = false;
      if (mid) { const p = apply(V[to].H, mid); tx = W / 2 - p.x * z; ty = Hh / 2 - p.y * z; } else z = 0;
      clampView(); rows(); status(); redraw();
    } catch (e) { tell('เปิดรูปไม่ได้', e.message); } finally { flipping = false; }
  }

  // --- list under the photo ---
  async function addMeasure(p) { // p = one of the view's presets, a line somebody named in another round, or only a name
    const { code, label, on } = p.label ? p : { label: p, on: 'fur' }, at = p.at && placeOf(p, shot.posture).at, base = baseOf(key);
    await flip(0); if (pic) return;
    // Taken inside the frame, the animal is about where the frame was: the line starts at its place, close up, where a finger is steadier in millimetres.
    let ends; if (at && shot.room && V[0] && shot.board === LAYOUT[base].board) {
      const [x, y, w, h] = shot.room; ends = [0, 2].map(i => apply(V[0].H, { x: x + (base === 'right' ? 1 - at[i] : at[i]) * w, y: y + at[i + 1] * h }));
      const [p, q] = ends; z = Math.min(4, 0.6 * Math.min(W, Hh) / Math.hypot(p.x - q.x, p.y - q.y)); clampView(); tx = W / 2 - (p.x + q.x) / 2 * z; ty = Hh / 2 - (p.y + q.y) / 2 * z; clampView();
    }
    const c = { x: (W / 2 - tx) / z, y: (Hh / 2 - ty) / z }, half = Math.min(W * 0.2 / z, cur.w * 0.2), s = Math.max(1, 1 / z), [a, b] = ends || [{ x: c.x - half, y: c.y }, { x: c.x + half, y: c.y }];
    // How the sheet stands to the body is said on a line that is level with the body (from above, where none is, on any), and the next line starts from that. m.near = what this spot itself needs, [offset, offsetErr].
    const near = nearOf(pet, code), last = shot.measures.findLast(q => !q.near || view.flat), more = last ? last.offset - (last.near?.[0] || 0) : 0, told = last?.offsetErr === last?.near?.[1] ? undefined : last?.offsetErr;
    const m = { label, ...(code && { code }), on, a: inside({ x: a.x, y: a.y, s, auto: true }), b: inside({ x: b.x, y: b.y, s, auto: true }), // auto = where the app put it, nobody has placed it yet
      offset: (near?.[0] || 0) + more, offsetErr: near && !(view.flat && told != null) ? near[1] : told, sheet: shot.measures.at(-1)?.sheet, ...(near && { near }) };
    shot.measures.push(m); sel = shot.measures.length - 1; end = 'a'; held = false; update(m); save(); rows(); redraw();
  }
  function advice(m, draft = m) { // what this value still needs. draft = offset as it stands in the boxes, while it is not confirmed for this sheet
    const bad = text => [el('p', { className: 'note bad' }, text)];
    if (m.bad === 'ends') return [el('p', { className: 'note' }, 'ลากปลายสายทั้งสองข้างไปที่จุดวัด ตัวเลขจะขึ้นเมื่อวางครบ')];
    if (m.bad === 'second' && !(m.a2 && m.b2)) return bad('เส้นนี้เคยวัดจาก 2 รูป แต่ตอนนี้ยังไม่มีจุดครบในรูปที่ 2 จึงยังไม่มีตัวเลข ชี้จุดเดิมทั้งสองปลายในรูปที่ 2 หรือกด “กลับไปใช้รูปเดียว”');
    if (m.bad === 'second') return bad('เส้นนี้วัดจาก 2 รูป แต่รูปที่ 2 ไม่มีแผ่นอ้างอิงที่เลือกอยู่ จึงไม่ใช้ค่านี้ เลือกแผ่นอ้างอิงเดิมใน “ปรับเทียบรูปนี้” ถ่ายรูปที่ 2 ใหม่ หรือกด “กลับไปใช้รูปเดียว”');
    if (m.bad === 'sheet') return bad(`แผ่น Marker ใน${m.stereo && !V[0].bent ? 'รูปที่ 2' : 'รูปแรก'}งอหรือขยับ จึงไม่ใช้ค่านี้ ติดแผ่นให้เรียบบนของแข็งแล้วถ่ายใหม่`);
    if (m.bad === 'moved') return [...bad(`ระยะเหลื่อม${m.offset || offsetB(m) ? ` ${[m.offset, m.offsetB].filter(v => v != null).map(v => lengthText(Math.abs(v))).join(' และ ')} มม. ` : ' 0 '}ของเส้นนี้บอกไว้กับ${boardName(m.sheet)} แต่ตอนนี้อ้างอิง${boardName(shot.board)} ซึ่งอาจอยู่ห่างกล้องไม่เท่ากัน แก้ตัวเลขด้านล่างให้ตรงกับแผ่นนี้ หรือกดปุ่มถ้าถูกแล้ว`), button(draft.offsetB != null ? 'ระยะเหลื่อมทั้งสองปลายใช้กับแผ่นนี้ได้' : draft.offset ? `จุดวัด${draft.offset > 0 ? 'ใกล้' : 'ไกล'}กล้องกว่าแผ่นนี้ ${lengthText(Math.abs(draft.offset))} มม.` : 'จุดวัดอยู่เสมอแผ่นนี้', () => { Object.assign(m, draft); delete m.sheet; update(m); save(); rows(); status(); redraw(); })];
    if (m.bad === 'lens') return bad(`${sides.map((s, i) => V[i]?.guessed && (i === 0 || m.stereo) && `รูปที่ ${i + 1}`).filter(Boolean).join(' และ ')} ไม่มีข้อมูลเลนส์ หรือถูกตัดขอบ ย่อ หรือถ่ายเป็นสัดส่วนอื่นจนข้อมูลเลนส์ใช้ไม่ได้ ใช้รูปต้นฉบับแบบ 4:3 หรือวัดระยะจริงจากเลนส์ถึงกลางแผ่นแล้วกรอกใน “ปรับเทียบรูปนี้” ก่อน`);
    if (m.bad === 'offset') return bad(`ระยะเหลื่อมฝั่งใกล้กล้องรวมช่อง ± แล้วต้องไม่เกิน ${lengthText(MOST_OFFSET * V[0].pose.distance)} มม. (80% ของระยะกล้อง) แก้ตัวเลขด้านล่าง`);
    if (m.bad === 'weak') {
      const all = onBoard(shot.board), seen = Math.min(...(m.stereo ? V : [V[0]]).map(v => v.pts.img.length / 4)), one = { ...m, offset: 0 }; oneLine(one); value(one, V);
      return bad(`ยังไม่ให้ตัวเลข เพราะ${seen < all ? `เห็น Marker แค่ ${seen} จาก ${all} ตัว ถ่ายใหม่ให้เห็นครบทุกตัว` : all === 1 ? 'Marker ตัวเดียวเล็กเกินไปสำหรับเส้นนี้ ถ่ายใหม่โดยใช้บอร์ดใหญ่ A4' : `เส้นนี้สั้นหรืออยู่ไกลแผ่นเกินกว่าความคมของรูป ถ่ายใหม่ด้วย${CAMERA}ซึ่งรูปคมกว่า หรือวางแผ่นให้ชิดขึ้น`} ถ้าฝืนใช้ ค่าอาจผิดได้มาก${m.stereo && one.mm != null ? ' หรือถ้าปลายทั้งสองห่างกล้องเท่าแผ่น กด “กลับไปใช้รูปเดียว” จะได้ตัวเลขทันที' : ''}`);
    }
    // most of the margin = more than half of it squared
    const flat = !m.stereo && V[0] && measure(V[0].pts, V[0].cam, m.a, m.b, m.offset, V[0].focalSigma, offsetErr(m), m.offsetB), doubt = flat && flat.byOffset ** 2 > flat.margin ** 2 / 2 ? [el('p', { className: 'note' }, `ค่า ± ส่วนใหญ่มาจากระยะเหลื่อม ถ้าผิดไป ${offsetErr(m)} มม. ความยาวจะผิด ${flat.byOffset.toFixed(1)} มม. วัดระยะเหลื่อมด้วยไม้บรรทัดแล้วลดช่อง ± หรือวัดจาก 2 รูป`)] : [];
    if (!m.stereo && V[0] && UPRIGHT.includes(m.code)) { // a height is measured straight up; leaning, it comes out too long
      const H = shiftPlane(V[0].H, V[0].cam, m.offset), [a, b] = [m.a, m.b].map(p => apply(invert(H), p)), extra = Math.hypot(a.x - b.x, a.y - b.y) - Math.abs(a.y - b.y);
      if (extra > 1) doubt.unshift(el('p', { className: 'note' }, `เส้นนี้เอียงจากแนวตั้งของแผ่น ความสูงจึงเกินไป ${extra.toFixed(1)} มม.`), button('ตั้งเส้นให้ตรง', () => { m.b = { ...m.b, ...inside({ ...apply(H, { x: a.x, y: b.y }) }) }; update(m); save(); rows(); redraw(); }));
    }
    if (!m.stereo && m.near?.[0] && m.offset === m.near[0]) doubt.unshift(el('p', { className: 'note' }, `จุดนี้มักอยู่${m.offset > 0 ? 'ใกล้' : 'ไกล'}กล้องกว่าแผ่น แอปจึงใส่ระยะเหลื่อมให้ ${lengthText(Math.abs(m.offset))} ±${offsetErr(m)} มม. ถ้าวัดจริงได้ให้แก้ตัวเลขด้านล่าง`));
    if (!shot.second || !V[1]) return doubt;
    const r = solid.get(m), left = !m.a2 + !m.b2, wide = apart(V[0], V[1]), way = dot(V[1].pose.eye.map((v, i) => v - V[0].pose.eye[i]), V[0].pose.axes.map(v => v[0])), step = `ก้าวไปทาง${way > 0 ? 'ขวา' : 'ซ้าย'}ไกลกว่าเดิมอีกราว ${Math.max(1, Math.round(2 * lensDistance(V[1]) * Math.sin((AWAY - wide) * Math.PI / 360) / 50)) * 5} ซม.`; // from where photo 2 was taken to where it would lie AWAY degrees from photo 1
    if (left) return [el('p', { className: 'note' }, left === 2 ? 'ค่านี้ยังมาจากรูปเดียว ชี้จุดเดิมในรูปที่ 2 เพื่อวัดแบบ 3 มิติ' : 'เหลือปลายสายอีกข้างในรูปที่ 2')];
    if (!r || m.bad === 'angle') return [el('p', { className: 'note bad' }, `สองรูปถ่ายจากมุมใกล้กันไป${r ? ` (${r.angle.toFixed(0)}°)` : ''} จึงยังไม่ใช้ค่านี้ ถ่ายรูปที่ 2 ใหม่ให้มุมต่างกัน 20–40°${wide < AWAY ? ' ' + step : ''}`)];
    if (m.bad) return [el('p', { className: 'note bad' }, `จุดในสองรูปไม่ตรงกัน เหลื่อมอยู่ ${lengthText(r.gap)} มม. จึงยังไม่ใช้ค่านี้ ลากจุดให้อยู่บนเส้นประ ถ้ายังไม่ได้แปลว่าน้องขยับระหว่างรูป`)];
    const one = { ...m }; oneLine(one); value(one, V); // on a nose or an eye, finding the very same spot again costs more than a wrong depth
    return [el('p', { className: 'note' }, 'วัดแบบ 3 มิติจาก 2 รูป'), m.margin > PASS(m.mm) && wide < AWAY - 8 && el('p', { className: 'note' }, `สองรูปมุมต่างกันแค่ ${wide.toFixed(0)}° ถ้าถ่ายรูปที่ 2 ใหม่ ให้${step} ค่า ± ของเส้นนี้จะแคบลง`), one.mm != null && one.margin < 0.7 * m.margin && el('p', { className: 'note' }, `เส้นสั้นอย่างนี้ รูปเดียวแม่นกว่า ±${one.margin.toFixed(1)} แทน ±${m.margin.toFixed(1)} มม. กด “กลับไปใช้รูปเดียว”`)].filter(Boolean);
  }
  function rows() {
    const named = new Map(all.flatMap(k => pet.shots[k].measures).filter(m => !m.code && ![OTHER, NAMELESS].includes(m.label) && !view.presets.some(p => p.label === m.label)).map(m => [m.label, { label: m.label, on: m.on || 'fur' }])); // own names from the other rounds, to measure the same thing again
    const used = new Set(shot.measures.flatMap(m => [m.code, m.label])), any = shot.measures.length, pose = el('select', { onchange: e => { if (e.target.value) shot.posture = e.target.value; else delete shot.posture; save(); rows(); } }, el('option', { value: '' }, 'ท่าตามที่แนะนำ'), Object.entries(POSTURE).map(([k, t]) => el('option', { value: k, selected: k === shot.posture }, t)));
    const free = view.presets.filter(p => !used.has(p.code) && !used.has(p.label) && !spoilt(p.code, shot)), own = SHOP.filter(c => fits(c, shot.posture)).map(c => free.find(p => p.code === c)).filter(Boolean), add = (p, look) => button('+ ' + (p.label || p), () => addMeasure(p), look);
    list.replaceChildren(
      el('div', { className: 'chips' }, rounds(), any > 0 && roundOf(all.at(-1)) < 999 && button('+ วัดรอบใหม่', () => capture(pet, `${baseOf(key)}~${roundOf(all.at(-1)) + 1}`))),
      shot.second ? el('div', { className: 'tabs' }, [0, 1].map(i => el('button', { type: 'button', className: i === pic ? 'main' : '', 'aria-pressed': String(i === pic), disabled: !blobs[i], onclick: () => flip(i) }, `รูปที่ ${i + 1}`)))
        : el('div', { className: 'tabs' }, button('เพิ่มรูปที่ 2 เพื่อวัดแบบ 3 มิติ', () => capture(pet, key, true))),
      el('div', { className: 'chips' }, own.map((p, i) => add(p, i ? '' : 'main')), !own.length && any > 0 && el('span', { className: 'lv pass' }, 'ครบตามใบวัดของร้านแล้ว')), el('details', { open: more1 }, el('summary', { onclick: () => { more1 = !more1; } }, 'จุดอื่นนอกใบวัด'), el('div', { className: 'chips' }, [...free.filter(p => !own.includes(p)), ...[...named.values()].filter(p => !used.has(p.label)), OTHER].map(p => add(p)))),
      any ? el('p', { className: 'soft' }, pic ? 'ลากปลายสายไปที่จุดเดิมบนตัวน้อง จุดนั้นอยู่บนเส้นประ ถ้าชี้จุดเดิมไม่ได้ เช่น ขอบลำตัว ให้ใช้รูปเดียว' : 'ถ่างนิ้วซูมเข้าก่อนลากปลายสาย แล้วใช้ปุ่มลูกศรใต้รูปขยับทีละพิกเซลให้ตรง ค่า ± จะแคบลง') : '',
      pic && greys[0] && shot.measures[sel] && !['a', 'b'].every(e => placed(shot.measures[sel], e)) ? button('ช่วยหาจุดเดิมของเส้นที่เลือก', () => seek(shot.measures[sel]), 'main') : '',
      whoMoved(shot.measures),
      any ? el('label', {}, 'ท่าของน้องในรูปนี้', pose) : '', ...(any && ['front', 'left', 'right'].includes(baseOf(key)) ? [['ears', 'หูลู่ ไม่อยู่ตามปกติ'], ['grin', 'ยิ้ม อ้าปาก หรือแลบลิ้น']].map(([k, t]) => el('label', { className: 'tick' }, el('input', { type: 'checkbox', checked: !!shot[k], onchange: e => { if (e.target.checked) shot[k] = true; else delete shot[k]; save(); rows(); } }), t)) : []), shot.posture === 'bent' && any ? el('p', { className: 'note' }, 'น้องก้มหรือบิดตัว รูปนี้จึงใช้ได้เฉพาะค่าที่ไม่ขึ้นกับท่า เช่น ความกว้างหัว ตา ปาก และหู ค่าอื่นไม่นับในหน้าสรุปและใบงาน') : '',
      ...shot.measures.map((m, i) => {
        const out = el('output', {}, valueNodes(m)), more = el('details', { hidden: !m.parts }, el('summary', {}, 'ค่า ± มาจากอะไร'), el('div', {}, budget(m))); Object.defineProperties(m, { out: { value: out, configurable: true }, more: { value: more, configurable: true } }); // not enumerable, so not saved
        const tips = el('div', { className: 'stack' }, ...advice(m));
        const far = el('select', { 'aria-label': 'จุดวัดอยู่ใกล้หรือไกลกว่า Marker' }, el('option', { value: 1 }, 'ใกล้กล้องกว่าแผ่น'), el('option', { value: -1, selected: m.offset < 0 }, 'ไกลกล้องกว่าแผ่น'));
        const gap = el('input', { type: 'text', inputMode: 'decimal', value: String(Math.abs(m.offset)), 'aria-label': 'ระยะเหลื่อม มิลลิเมตร' }), err = el('input', { type: 'text', inputMode: 'decimal', value: String(offsetErr(m)), 'aria-label': 'ระยะเหลื่อมอาจผิดได้กี่มิลลิเมตร' });
        const draft = { offset: m.offset, offsetErr: m.offsetErr, ...(m.offsetB != null && { offsetB: m.offsetB }) }, two = m.offsetB != null;
        const farB = two && el('select', { 'aria-label': 'ปลาย B อยู่ใกล้หรือไกลกว่า Marker' }, el('option', { value: 1 }, 'B ใกล้กล้องกว่าแผ่น'), el('option', { value: -1, selected: m.offsetB < 0 }, 'B ไกลกล้องกว่าแผ่น')), gapB = two && el('input', { type: 'text', inputMode: 'decimal', value: String(Math.abs(m.offsetB)), 'aria-label': 'ระยะเหลื่อมของปลาย B มิลลิเมตร' });
        if (two) { [...far.options].forEach(o => { o.text = 'A ' + o.text; }); farB.onchange = gapB.onchange = () => { const v = typed(gapB.value || '0'); if (v <= 1e4) draft.offsetB = farB.value * v || 0; if (!m.sheet || m.sheet === shot.board) Object.assign(m, draft); gapB.value = String(Math.abs(draft.offsetB)); update(m); tips.replaceChildren(...advice(m, draft)); save(); status(); redraw(); }; }
        far.onchange = gap.onchange = err.onchange = ({ target }) => {
          const v = target === gap && gap.value.trim() ? typed(gap.value) : amount(gap.value || 0), e = target === err ? typed(err.value) : amount(err.value);
          if (v <= 1e4) draft.offset = far.value * v || 0; if (!err.value.trim()) draft.offsetErr = undefined; else if (e <= 1e4 && e !== offsetErr(draft)) draft.offsetErr = e;
          if (target === gap && gap.value.trim() && v <= 1e4) delete m.sheet; if (!m.sheet || m.sheet === shot.board) Object.assign(m, draft); // the old sheet keeps what was said about it
          gap.value = String(Math.abs(draft.offset)); err.value = String(offsetErr(draft)); update(m); tips.replaceChildren(...advice(m, draft)); save(); status(); redraw(); }; // kept as typed: value() says when it cannot be right
        const pick = () => { if (sel !== i) { sel = i; held = false; [...list.querySelectorAll('.m')].forEach((r, j) => r.classList.toggle('on', j === i)); redraw(); } };
        return el('div', { className: 'm' + (i === sel ? ' on' : ''), onpointerdown: pick, onfocusin: pick },
          el('div', { className: 'top' }, el('input', { value: m.label, maxLength: 60, 'aria-label': 'ชื่อค่าที่วัด', onchange: e => { m.label = e.target.value.trim() || NAMELESS; save(); } }), out),
          ...defined(m), tips, coat(m),
          m.stereo || m.lost ? '' : [el('div', { className: 'off' }, far, gap, el('span', {}, '±'), err, el('span', {}, 'มม.')), two && el('div', { className: 'off' }, farB, gapB)],
          more,
          m.was?.length ? el('details', {}, el('summary', {}, `ค่าก่อนคำนวณใหม่ (${m.was.length}${m.was.length >= KEEP ? ' ค่าล่าสุด เก่ากว่านี้ไม่ได้เก็บ' : ''})`), el('ul', { className: 'steps' }, m.was.map(w => el('li', {}, `${lengthText(w.mm)} ±${spreadText(w)} มม. ก่อน${CHANGED[w.why]} เมื่อ ${new Date(w.at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })} `, el('small', {}, basis(w.by)))))) : '',
          el('div', { className: 'row' }, !(m.stereo || m.lost) && button(two ? 'สองปลายเหลื่อมเท่ากัน' : 'ปลาย B เหลื่อมไม่เท่าปลาย A', () => { if (two) delete m.offsetB; else m.offsetB = m.offset; update(m); save(); rows(); status(); redraw(); }, 'quiet'),
            (m.a2 || m.b2 || m.lost) && button('กลับไปใช้รูปเดียว', () => { // the offset was out of sight while two photos were in use, and may come from the line before
              if (m.offsetB != null && !confirm('เส้นนี้มีระยะเหลื่อมแยกสองปลายค้างอยู่ กด ตกลง ถ้ายังถูกต้อง กด ยกเลิก จะใช้ 0 ทั้งสองปลาย')) { m.offset = 0; delete m.offsetB; delete m.offsetErr; delete m.sheet; }
              else if (m.offset && m.offsetB == null) { if (!confirm(`เส้นนี้มีระยะเหลื่อมค้างอยู่ ${lengthText(Math.abs(m.offset))} มม. กด ตกลง ถ้าปลายทั้งสองอยู่${m.offset > 0 ? 'ใกล้' : 'ไกล'}กล้องกว่าแผ่นเท่านี้จริง กด ยกเลิก ถ้าอยู่เสมอแผ่น จะใช้ 0`)) { m.offset = 0; delete m.offsetErr; } delete m.sheet; }
              oneLine(m); forget(m); update(m); save(); rows(); redraw(); }, 'quiet'),
            button('ลบเส้นนี้', () => { shot.measures.splice(i, 1); forget(m); held = false; sel = Math.max(0, sel - (i <= sel ? 1 : 0)); save(); rows(); redraw(); }, 'danger')));
      }));
  }

  // what exactly is measured, and what the spots lie on
  function defined(m) {
    const p = m.code && view.presets.find(p => p.code === m.code), on = el('select', { 'aria-label': 'จุดวัดอยู่บนอะไร', onchange: e => {
      if (e.target.value === 'touch' && !confirm('ใช้ชนิดนี้เมื่อคลำถึงผิวหรือกระดูกแล้วติดเครื่องหมายไว้บนตัวน้อง และเห็นเครื่องหมายนั้นในรูป ใช่ไหม')) { e.target.value = m.on || ''; return; }
      m.on = e.target.value; save(); } }, !SURFACE[m.on] && el('option', { value: '', selected: true, disabled: true }, 'ยังไม่ได้ระบุ'), Object.entries(SURFACE).map(([k, t]) => el('option', { value: k, selected: k === m.on }, t)));
    return [p && el('div', { className: 'def' }, picture1(p), el('p', {}, `A ${p.from}`, el('br'), `B ${p.to}`, el('small', {}, ' ระยะตรงจากจุดถึงจุด'))), el('label', { className: 'def' }, 'จุดวัดอยู่บน', on)];
  }
  // How deep the coat is at each end, read with a ruler, and an end that cannot be seen: both are told by hand, a photo shows neither.
  function coat(m) {
    const ends = m.on === 'fur' ? view.presets.find(p => p.code === m.code)?.coat ?? 'ab' : '', said = el('p', {}), tell1 = () => { const r = m.mm != null && underFur(m, m.furs); said.textContent = r ? `ใต้ขนราว ${briefText(r).join(' ±')} มม.` : ''; }, both = (what, make) => el('div', { className: 'ends' }, el('span', {}, what), ...make);
    const depth = [...ends].map(e => { const i = 'ab'.indexOf(e); return el('label', {}, `ปลาย ${e.toUpperCase()}`, el('input', { type: 'text', inputMode: 'decimal', placeholder: 'มม.', value: m.furs?.[i] ? String(m.furs[i]) : '', 'aria-label': `ขนหนาที่ปลาย ${e.toUpperCase()} มิลลิเมตร`, onchange: ({ target }) => { const v = target.value.trim() ? typed(target.value) : 0, furs = [...(m.furs || [0, 0])]; if (v >= 0 && v <= 200) furs[i] = v; target.value = furs[i] ? String(furs[i]) : ''; if (furs.some(Boolean)) m.furs = furs; else delete m.furs; save(); tell1(); } })); });
    const seen = ['a', 'b'].map(e => el('label', {}, `ปลาย ${e.toUpperCase()}`, el('select', { 'aria-label': `ปลาย ${e.toUpperCase()} เห็นชัดไหม`, onchange: ({ target }) => { const s = { ...m.seen, [e]: target.value }; if (!s[e]) delete s[e]; if (Object.keys(s).length) m.seen = s; else delete m.seen; update(m); save(); } }, el('option', { value: '' }, 'เห็นชัด'), Object.entries(UNSEEN).map(([k, t]) => el('option', { value: k, selected: m.seen?.[e] === k }, t)))));
    tell1(); return el('details', { className: 'def', open: !!(m.furs || m.seen) }, el('summary', {}, 'ความหนาขน และจุดที่มองไม่เห็น'), el('div', { className: 'stack' }, ends && both('ขนหนากี่ มม. แหวกขนแล้วเสียบไม้บรรทัดถึงผิว', depth), said, both('เห็นจุดที่วางชัดไหม', seen)));
  }
  function picture1(p) { // the animal of the shooting guide with the line on it
    const { at: [x1, y1, x2, y2], pose } = placeOf(p, shot.posture), c = el('canvas', { width: 192, height: 192, role: 'img', 'aria-label': 'ภาพตัวอย่างตำแหน่ง A และ B' }), g = c.getContext('2d'), P = (x, y) => [16 + (baseOf(key) === 'right' ? 1 - x : x) * 160, 16 + y * 160], [a, b] = [P(x1, y1), P(x2, y2)];
    g.globalAlpha = 0.45; g.drawImage(ghost(baseOf(key), pose), 16, 16, 160, 160); g.globalAlpha = 1; g.strokeStyle = g.fillStyle = '#FFCE3A'; g.lineWidth = 6; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.font = '600 26px Bai,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; for (const [t, p, s] of [['A', a, -1], ['B', b, 1]]) { g.beginPath(); g.arc(...p, 7, 0, 7); g.fill(); const q = [p[0] + s * (b[0] - a[0]) / L * 20, p[1] + s * (b[1] - a[1]) / L * 20].map(v => Math.max(13, Math.min(179, v))); g.lineWidth = 5; g.strokeStyle = '#0E4A3C'; g.strokeText(t, ...q); g.fillText(t, ...q); }
    return c;
  }
  const basis = by => (by ? `สูตรรุ่น ${by.v}${by.scale ? `, แผ่น ${percent(by.scale)}${by.edition ? ` รุ่น ${by.edition}` : ''}` : ''}, เลนส์${{ taped: 'จากระยะที่กรอก', kept: 'ที่เคยกรอกไว้', file: 'จากไฟล์รูป' }[by.lens] || 'ประมาณเอา'}` : 'สูตรของแอปรุ่นก่อนที่ยังไม่เก็บที่มา');
  async function dropRound() {
    if (!confirm(`ลบ${nameOf(key)}พร้อมรูปและค่าที่วัดในรอบนี้ไหม กู้คืนไม่ได้`)) return;
    const { [key]: gone, ...shots } = pet.shots; await busy('กำลังลบ…', async () => { await write(pet, { ...pet, shots }, photos => [0, 1].forEach(i => photos.delete(photoKey(id, key, i)))); location.hash = `/${id}/${roundsOf({ shots }, baseOf(key)).at(-1)}`; });
  }

  function askScale(board) { // null = the reference stays as it is
    const cur = scaleOf(shot), shown = String(+(perAxis(cur).reduce((s, v) => s + v / 2, 0) * 100).toFixed(2));
    const said = prompt(`เส้น 100 มม. บน${boardName(board)} วัดด้วยไม้บรรทัดได้กี่ มม. ถ้าพิมพ์พร้อมกับแผ่นเดิม กด ตกลง ได้เลย`, shown), v = amount(said ?? '');
    if (said === shown) return cur; if (v >= 80 && v <= 120) return v / 100; if (said !== null) tell('ยังไม่ได้เปลี่ยนแผ่น', 'กรอกความยาวจริงของเส้น 100 มม. บนแผ่นนั้นเป็นมิลลิเมตร ตั้งแต่ 80 ถึง 120'); return null;
  }
  function status() {
    // how far a spot lies from the sheet was said about the old one: m.sheet keeps which
    const boards = boardsIn(shot.markers), choose = () => el('label', {}, 'แผ่นอ้างอิง', el('select', { onchange: e => { const to = e.target.value, scale = shot.scales?.[to] ?? askScale(to); if (!scale) return status(); for (const m of shot.measures) m.sheet ??= shot.board; const errs = { ...shot.scaleErrs, ...(shot.board && { [shot.board]: scaleErrOf(shot) }), [to]: shot.scales?.[to] != null ? scaleErrOf(shot, to) : sameScale(scale, scaleOf(shot)) ? scaleErrOf(shot) : SCALE_ERR.line }; shot.scales = { ...shot.scales, ...(shot.board && { [shot.board]: scaleOf(shot) }), [to]: scale }; shot.scaleErrs = errs; shot.board = to; delete shot.level; remeasure(shot, 'sheet'); compute(); save(); status(); rows(); redraw(); } }, !boards.includes(shot.board) && el('option', { value: '', selected: true, disabled: true }, 'เลือกแผ่น'), boards.map(b => el('option', { value: b, selected: b === shot.board }, boardName(b)))));
    if (!V[0] && boards.length) return info.replaceChildren(el('p', { className: 'note bad' }, `อ่าน${boardName(shot.board)}ที่ใช้อ้างอิงอยู่ไม่ได้ จึงยังไม่มีตัวเลข เลือกแผ่นอื่นในรูปได้ ถ้าแผ่นนั้นอยู่ระยะเดียวกับจุดวัด หรือถ่ายใหม่`), choose(), button('ถ่ายใหม่', () => capture(pet, key)));
    if (!V[0]) return info.replaceChildren(el('p', { className: 'note bad' }, 'ไม่พบ Marker ในรูปนี้ จึงยังวัดไม่ได้ ถ่ายใหม่โดยให้เห็นขอบขาวรอบ Marker ครบทุกด้าน ไม่มีแสงสะท้อน และไม่เบลอ'), button('ถ่ายใหม่', () => capture(pet, key), 'main'));
    const lost = shot.second && !blobs[1] ? el('div', { className: 'stack' }, el('p', { className: 'note bad' }, 'ไฟล์รูปที่ 2 หายจากเครื่อง ค่าที่วัดจาก 2 รูปยังใช้ได้ แต่แก้จุดในรูปที่ 2 ไม่ได้จนกว่าจะถ่ายใหม่'), button('ถ่ายรูปที่ 2 ใหม่', () => capture(pet, key, true))) : shot.second && !V[1] && el('p', { className: 'note bad' }, `รูปที่ 2 ไม่เห็น${boardName(shot.board)} จึงใช้คู่กันไม่ได้ ถ่ายรูปที่ 2 ใหม่ให้เห็นแผ่นเดิม`);
    if (!V[pic]) return info.replaceChildren(lost, button('ถ่ายรูปที่ 2 ใหม่', () => capture(pet, key, true), 'main'));
    const p = V[pic].pose, q = quality(cur.markers, shot.board, b => scaleOf(shot, b), V[pic]), deep = V[0] && V[1] ? otherSheets(sides, V, b => scaleOf(shot, b)) : [], level = new Set(shot.level), odd = V[pic].pts.odd, notes = [];
    if (cur.f35 && cur.f35 < 20) notes.push('รูปนี้ถ่ายด้วยเลนส์ 0.5x ขอบภาพบิดเบี้ยว ถ่ายใหม่ด้วย 1x หรือ 2x');
    if (p.tilt > 12 && !shot.second) notes.push(`กล้องเอียงจากแผ่น Marker ${p.tilt.toFixed(0)}° แอปแก้ให้แล้วเฉพาะจุดที่อยู่ในระนาบเดียวกับแผ่น`);
    if (cur.cut) notes.push('รูปนี้ถูกตัดขอบหลังถ่าย ค่าเลนส์ในไฟล์จึงใช้ไม่ได้ เลือกรูปต้นฉบับแทน');
    if (cur.flaw) notes.push(ROUGH[cur.flaw].join(' '));
    if (V[pic].bent) notes.push('มุม Marker ไม่เรียงเป็นแผ่นเรียบ กระดาษงอ ขยับ หรือถูกตัดแยก ค่าจากรูปนี้จึงใช้ไม่ได้');
    if (odd != null) notes.push(`Marker ID ${odd} อ่านได้ไม่ตรงกับอันอื่น อาจโดนแสงสะท้อน เงา หรือกระดาษงอตรงนั้น แอปจึงไม่ใช้อันนี้ และคิดจากอีก ${V[pic].pts.ids.length} อัน`);
    for (const o of q.others) if (level.has(o.board) && o.differs) { // told to lie in one plane, and yet
      const d = deep.find(d => d.board === o.board), mm = d && Math.abs(d.nearer).toFixed(0); notes.push(`${boardName(o.board)} กับแผ่นอ้างอิงวัดได้ต่างกัน ${(Math.abs(o.error) * 100).toFixed(1)}% ทั้งที่บอกว่าติดเสมอกัน ` + (!d ? 'เป็นได้ทั้งพิมพ์คนละขนาดและติดไม่เสมอกัน รูปเดียวแยกไม่ได้ วัดขนาดทั้งสองแผ่นด้วยไม้บรรทัด หรือเพิ่มรูปที่ 2' : Math.abs(d.error) > 0.005 ? `จาก 2 รูปเห็นว่าขนาดจริงต่างกัน ${(Math.abs(d.error) * 100).toFixed(1)}% วัดขนาดทั้งสองแผ่นด้วยไม้บรรทัด` : `จาก 2 รูปเห็นว่าขนาดตรงกัน แต่แผ่นนั้นอยู่${d.nearer > 0 ? 'ใกล้' : 'ไกล'}กล้องกว่า ${mm} มม.`));
    } else if (!level.has(o.board) && Math.abs(o.error) > 0.03) notes.push(`${boardName(o.board)} อ่านขนาดเพี้ยนไป ${(o.error * 100).toFixed(1)}% แสดงว่าสองแผ่นอยู่ห่างจากกล้องไม่เท่ากัน เลือกแผ่นอ้างอิงที่อยู่ระยะเดียวกับจุดวัดได้ใน “ปรับเทียบรูปนี้”`);
    const good = q.others.filter(o => (level.has(o.board) ? !o.differs : Math.abs(o.error) <= 0.03));
    const number = (value, change, placeholder = '', why) => el('input', { type: 'text', inputMode: 'decimal', value, placeholder, onchange: e => { const v = typed(e.target.value); if (v > 0) apply1(() => change(v), why); else { compute(); status(); rows(); redraw(); } } });
    const apply1 = (change, why) => { recalibrate(pet, shot, change, why).then(n => n && tell('แก้รูปอื่นให้ด้วยแล้ว', `อีก ${n} รูปใช้ค่าเลนส์จากรูปนี้ ตัวเลขของเส้นที่ใส่ระยะเหลื่อมหรือวัดจาก 2 รูปในรูปเหล่านั้นจึงเปลี่ยนตาม`), e => tell('บันทึกไม่สำเร็จ', e.message)); compute(); status(); rows(); redraw(); };
    const resize = (scale, err, paper) => { const typed = sides.filter(p => p.known === 1); rescaleShot(shot, scale, err, paper); if (typed.some(p => p.known !== 1)) tell('พักระยะกล้องที่กรอกไว้', 'ระยะที่กรอกไว้ขัดกับภาพแผ่นเมื่อใช้สเกลนี้ แอปเก็บระยะไว้แต่ยังไม่ใช้คำนวณ ตรวจว่าวัดเส้น 100 มม. ถูกต้อง ถ้าแก้สเกลแล้วเข้ากัน แอปจะกลับมาใช้ระยะนั้นเอง'); };
    const wasOpen = info.querySelector('details')?.open;
    info.replaceChildren(
      el('p', {}, `อ้างอิง${boardName(shot.board)} กล้องห่างประมาณ ${(lensDistance(V[pic]) / 10).toFixed(0)} ซม. ` + (V[1] ? `สองรูปมุมต่างกัน ${apart(V[0], V[1]).toFixed(0)}°` : `ถ้าจุดวัดเหลื่อมจากแผ่น 10 มม. ค่าจะเพี้ยน ${(1000 / p.distance).toFixed(1)}%`)),
      lost || '', ...notes.map(t => el('p', { className: 'note bad' }, t)),
      good.length ? el('p', { className: 'note' }, `ตรวจทานกับ Marker อีกแผ่น คลาดเคลื่อน ${(Math.max(...good.map(o => Math.abs(o.error))) * 100).toFixed(1)}%`) : '',
      el('details', { open: !!wasOpen }, el('summary', {}, 'ปรับเทียบรูปนี้'), el('div', { className: 'stack' },
        boards.length > 1 ? choose() : '',
        q.others.map(o => el('label', { className: 'tick' }, el('input', { type: 'checkbox', checked: level.has(o.board), onchange: e => { e.target.checked ? level.add(o.board) : level.delete(o.board); shot.level = [...level]; if (!shot.level.length) delete shot.level; compute(); save(); status(); rows(); redraw(); } }), `${boardName(o.board)}ติดเสมอกับแผ่นอ้างอิง ใช้ตรวจทานได้${o.fine ? 'ละเอียดถึง 1%' : ` แต่แผ่นนี้เล็ก ตรวจได้หยาบแค่ ${(400 * o.sigma).toFixed(0)}%`}`)),
        el('label', {}, 'ระยะจริงจากเลนส์ถึงกลางแผ่น Marker วัดเป็นเส้นตรง (มม.)', number(cur.taped?.board === shot.board ? String(cur.taped.mm) : '', v => {
          const was = cur.taped; cur.taped = { mm: v, board: shot.board };
          if (applyTaped(cur, scaleOf(shot))) return sides.forEach(s => s !== cur && carryLens(cur, s));
          if (was) cur.taped = was; else delete cur.taped; tell('ใช้ระยะนี้ไม่ได้', 'ระยะนี้ขัดกับภาพแผ่น แผ่นในรูปงอ หรือแผ่นเล็กเกินกว่าจะคำนวณเลนส์ได้ วัดจากเลนส์ถึงกลางแผ่น Marker แล้วกรอกเป็นมิลลิเมตร หรือใช้รูปที่เห็นบอร์ดใหญ่ A4');
        }, `ประมาณ ${lensDistance(V[pic]).toFixed(0)}`)),
        el('small', {}, 'มีผลกับเส้นที่ใส่ระยะเหลื่อมและเส้นที่วัดจาก 2 รูป ' + (cur.known === 1 ? `ใช้ระยะที่กรอกไว้ ${cur.taped.mm} มม. ถึง${boardName(cur.taped.board)}` : cur.known ? 'ใช้ค่าที่เคยกรอกไว้กับเลนส์นี้' : cur.f35 && isWhole(cur) ? 'คำนวณจากข้อมูลเลนส์ในรูป' + (cur.other ? ' ซึ่งไม่ใช่รูปจาก iPhone จึงเผื่อค่าเลนส์ไว้มากกว่า' : '') : 'รูปนี้ไม่มีข้อมูลเลนส์ที่ใช้ได้ ค่านี้จึงเป็นการประมาณ') + (cur.taped && cur.known !== 1 ? ` ระยะ ${cur.taped.mm} มม. ถึง${boardName(cur.taped.board)}ที่กรอกไว้ยังเก็บอยู่แต่ไม่ได้ใช้ เพราะขัดกับภาพแผ่นที่สเกลนี้ แก้สเกลหรือระยะให้ถูกแล้วแอปจะคำนวณใหม่` : '') + (cur.lens && cur.focalErr > LENS_SURE ? ' แผ่นในรูปนี้เล็กเกินกว่าจะจำค่าเลนส์ไปใช้กับรูปอื่น ถ้าอยากให้จำ กรอกกับรูปที่เห็นบอร์ดใหญ่ A4' : cur.lens ? ' กรอกหนึ่งครั้ง แอปจะจำไว้ใช้กับกล้องในแอป' : ' ค่าที่กรอกใช้กับรูปนี้เท่านั้น')),
        el('label', {}, `เส้น 100 มม. บน${boardName(shot.board)} วัดได้จริงกี่ มม.`, number(sameScale(scaleOf(shot), perAxis(scaleOf(shot))[0]) ? String(+(perAxis(scaleOf(shot))[0] * 100).toFixed(2)) : '', v => { if (v >= 80 && v <= 120) resize(v / 100, SCALE_ERR.line); }, percent(scaleOf(shot)), 'scale')),
        el('div', { className: 'row' }, button('วัดแผ่นสองแนวให้แม่นขึ้น', () => rulerDialog(`ขนาดจริงของ${boardName(shot.board)}ในรูปนี้`, (scale, err) => { apply1(() => resize(scale, err), 'scale'); })),
          papers().filter(p => !shot.paper || p.id !== shot.paper.id || !sameScale(p.scale, scaleOf(shot)) || p.err !== scaleErrOf(shot)).map(p => button(`รูปนี้ใช้ “${p.name}”`, () => { const c = paperCopy(p); apply1(() => resize(c.printScale, c.scaleErr, c.paper), 'scale'); }))),
        el('small', {}, `${shot.paper ? `ถ่ายด้วย “${shot.paper.name}”` : 'ไม่ได้บันทึกว่าใช้แผ่นใบไหน'} ${scaleErrOf(shot) >= SCALE_ERR.none ? 'ยังไม่ได้วัดด้วยไม้บรรทัด ค่าจากรูปนี้จึงเป็นแค่ประมาณการ' : scaleErrOf(shot) > SCALE_ERR.sides ? 'ยังไม่ได้วัดทั้งสองแนว ค่า ± จึงเผื่อขนาดแผ่นไว้ด้วย' : 'วัดแล้วทั้งสองแนว'}`))));
  }

  show(el('header', { className: 'mat' }, button('‹ กลับ', () => (location.hash = '/' + id), 'quiet'), el('h1', {}, nameOf(key)), button('ถ่ายใหม่', () => capture(pet, key, pic === 1), 'quiet')),
    cv, pad, tip, el('main', { className: 'wrap' }, list, info));
  compute(); status(); V[0] ? rows() : list.replaceChildren(el('div', { className: 'chips' }, rounds()));
  const fitCanvas = () => {
    if (!cv.isConnected) return ro.disconnect();
    const first = !W; W = cv.clientWidth; Hh = cv.clientHeight; cv.width = Math.round(W * devicePixelRatio); cv.height = Math.round(Hh * devicePixelRatio);
    if (first) z = 0; clampView(); draw();
  };
  const ro = new ResizeObserver(fitCanvas); fitCanvas(); // sized before the first tap can arrive
  ro.observe(cv); document.fonts?.ready.then(redraw);
}

// ---------- backup ----------
// One line `pet-measure-2 3 <bytes>`, that many bytes of JSON { pets, sum, papers, papersSum, photos: [[key, type, bytes], ...] } (papers = the measured sheets, not in files of the first releases), then the photos one after the other as they are. Nothing has to be in memory as a whole, neither here nor in restore().
// sum is the fingerprint of the pets as written, and each photo in them carries its own. Versions 1 and 2 were one JSON text with { app, version, photos: { key: data URL }, pets, sum }; version 1 had no fingerprints.
const SAVED = 'pet-measure-2 3 ';
async function backup(only) { // only: the id of one pet, when all of them make too large a file
  const notes = [];
  const file = await busy('กำลังรวมรูปและค่าที่วัด…', async () => {
    const pets = [], list = [], files = []; let waiting = 0;
    for (const { id } of await allPets()) {
      if (only && id !== only) continue; const have = new Map();
      const p = await store(BOTH, 'readonly', (records, photos) => { // one look per pet, so record and photos belong together; photo by photo, each handed over to the browser before the next is read
        const keys = photos.getAllKeys(photosOf(id)); keys.onsuccess = () => { const next = i => { const k = keys.result[i]; if (k) photos.get(k).onsuccess = e => { have.set(k, unpack(e.target.result)); next(i + 1); }; }; next(0); }; return records.get(id);
      });
      if (!p) continue; pets.push(p); waiting += [...have.keys()].filter(k => k.split('/')[2] === 'draft').length;
      for (const k in p.shots) for (const i of p.shots[k].second ? [0, 1] : [0]) {
        const at = photoKey(id, k, i), b = have.get(at), q = i ? p.shots[k].second : p.shots[k], sum = b && await sha(b);
        if (b && (q.sha ||= sum) === sum) { list.push([at, b.type, b.size]); files.push(b); } else notes.push(`${p.name}: รูปที่ ${i + 1} ของ${nameOf(k)}${b ? 'ในเครื่องไม่ใช่รูปเดียวกับที่ใช้วัด' : 'หายจากเครื่อง'} ในไฟล์มีแต่ค่าที่วัด`);
      }
    }
    if (waiting) notes.push(`รูปแรกที่ถ่ายค้างไว้ ${waiting} รูปไม่อยู่ในไฟล์นี้ กด “ใช้รูปนี้” ในหน้าโปรไฟล์ก่อนถ้าอยากสำรองด้วย`);
    const text = JSON.stringify(pets), now = paperNow(), sheets = JSON.stringify([now, ...papers().filter(p => p.id !== now.id)]), head = new Blob([`{"pets":${text},"sum":"${await sha(text)}","papers":${sheets},"papersSum":"${await sha(sheets)}","photos":${JSON.stringify(list)}}`]); return new File([`${SAVED}${head.size}\n`, head, ...files], `pet-measure-${only ? only + '-' : ''}${new Date().toISOString().slice(0, 10)}.petbackup`, { type: 'application/octet-stream' });
  });
  if (file) giveFile('ไฟล์สำรองพร้อมแล้ว', file, notes, [], () => { if (!only) setting('saved-all', Date.now()); });
}
// iOS shares only from a fresh tap, so the file is built first and saved from this second button
function giveFile(title, file, notes = [], how = [], done = () => {}) {
  const d = dialog(el('h2', {}, title), el('p', {}, `${file.name} (${(file.size / 1e6).toFixed(1)} MB)`), notes.map(t => el('p', { className: 'note bad' }, t)), how.map(t => el('p', {}, t)), button('บันทึกไฟล์', async () => {
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch { return; } }
    else { const a = el('a', { href: URL.createObjectURL(file), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    done(); d.close();
  }, 'main'), button('ยกเลิก', () => d.close(), 'quiet'));
}

// A backup file can come from anywhere: rebuild every record from checked fields only. Too long is an error, never cut short in silence.
const num = (v, lo, hi) => { v = +v; if (!(v >= lo && v <= hi)) throw 0; return v; }, str = (v, most) => { v = String(v ?? ''); if (v.length > most) throw 0; return v; }, real = v => (Array.isArray(v) ? [num(v[0], 0.5, 2), num(v[1], 0.5, 2)] : num(v, 0.5, 2));
const cleanPaper = p => ({ id: /^[a-z0-9]{1,24}$/.exec(p.id)[0], name: str(p.name, 60), scale: real(p.scale), err: num(p.err, 0, 0.1), ...(p.edition && { edition: num(p.edition, 1, 99) }), ...(p.printed && { printed: str(p.printed, 10) }) });
function cleanPet(p) {
  const pt = q => ({ x: num(q.x, -1e5, 1e5), y: num(q.y, -1e5, 1e5), ...(q.s && { s: num(q.s, 1, 1e4) }), ...(q.auto && { auto: true }), ...(q.like && { like: [num(q.like[0], -1e5, 1e5), num(q.like[1], -1e5, 1e5)] }) });
  const sheet = b => Object.values(MARKERS).find(m => m.board === b).board, one = (v, list) => { if (!(v in list)) throw 0; return v; };
  const basisOf = b => ({ v: num(b.v, 1, 1e4), ...(b.lens && { lens: str(b.lens, 10) }), ...(b.scale && { scale: real(b.scale) }), ...(b.board && { board: sheet(b.board) }), ...(b.edition && { edition: num(b.edition, 1, 99) }) });
  const pet = { id: str(p.id, 24), name: str(p.name, 60) || 'ไม่มีชื่อ', species: str(p.species, 20), note: str(p.note, 1e5), ...(SIZES[p.size] && { size: p.size }), ...(p.work && { work: cleanWork(p.work) }), ...(p.tape && { tape: Object.fromEntries(SHOP.filter(c => p.tape[c] != null).map(c => [c, num(p.tape[c], 1, 1e4)])) }), ...(p.taped && { taped: { who: str(p.taped.who, 40), at: num(p.taped.at, 0, 1e14) } }), ...(p.asked && { asked: Object.fromEntries(Object.keys(ASK).filter(k => p.asked[k] === true).map(k => [k, true])) }), created: num(p.created, 0, 1e14), shots: {} };
  if (!/^[a-z0-9]{4,24}$/.test(pet.id) || typeof p.shots !== 'object' || !p.shots || Array.isArray(p.shots) || Object.keys(p.shots).some(k => !isKey(k))) throw 0; // no photo list is not the same as an empty one
  for (const k in p.shots) {
    const s = p.shots[k];
    if (!/^data:image\/jpeg;base64,[\w+/=]+$/.test(s.thumb)) throw 0;
    const photo = q => ({ w: num(q.w, 1, 1e5), h: num(q.h, 1, 1e5), ...(q.sha && { sha: /^[0-9a-f]{64}$/.exec(q.sha)[0] }), f: num(q.f, 1, 1e6), f35: q.f35 ? num(q.f35, 1, 2000) : null, ...(typeof q.whole === 'boolean' && { whole: q.whole }), source: q.source === 'live' ? 'live' : 'file', ...(q.lens && { lens: str(q.lens, 300) }), ...(q.zoom != null && { zoom: num(q.zoom, 1, 100) }), ...(['blur', 'dark', 'bright'].includes(q.flaw) && { flaw: q.flaw }), ...(q.blur != null && { blur: num(q.blur, 0, 100) }), ...(q.cut === true && { cut: true }), ...(q.other === true && { other: true }), ...([1, 2].includes(q.known) && { known: q.known }), ...(q.focalErr != null && { focalErr: num(q.focalErr, 0, 1) }), ...(q.taped && { taped: { mm: num(q.taped.mm, 1, 1e6), board: Object.values(MARKERS).find(m => m.board === q.taped.board).board } }),
      markers: q.markers.filter(m => MARKERS[m.id] && m.corners.length === 4).map(m => ({ id: +m.id, corners: m.corners.map(pt) })) });
    const first = photo(s), seen = boardsIn(first.markers);
    // facts that only make sense together: half of them would give a wrong number that looks right
    for (const q of [first, s.second && photo(s.second)]) if (q && ((q.known === 1 && !q.taped) || (q.taped && !boardsIn(q.markers).includes(q.taped.board)))) throw 0;
    if (s.board && !Object.values(MARKERS).some(m => m.board === s.board)) throw 0;
    if (s.measures.some(m => m.stereo === true && !m.a2 !== !m.b2)) throw 0;
    pet.shots[k] = { ...first, ...(s.second && { second: photo(s.second) }), board: s.board || seen[0] || null, printScale: real(s.printScale), ...(s.scaleErr != null && { scaleErr: num(s.scaleErr, 0, 0.1) }), ...(s.scales && { scales: Object.fromEntries(Object.entries(s.scales).map(([b, v]) => [sheet(b), real(v)])) }), ...(s.scaleErrs && { scaleErrs: Object.fromEntries(Object.entries(s.scaleErrs).map(([b, v]) => [sheet(b), num(v, 0, 0.1)])) }),
      ...(s.paper && { paper: { id: str(s.paper.id, 24), name: str(s.paper.name, 60), ...(s.paper.edition && { edition: num(s.paper.edition, 1, 99) }), ...(s.paper.printed && { printed: str(s.paper.printed, 10) }) } }), ...(s.posture && { posture: one(s.posture, POSTURE) }), ...(s.ears === true && { ears: true }), ...(s.grin === true && { grin: true }), ...(s.level?.length && { level: s.level.map(sheet) }), taken: num(s.taken, 0, 1e14), thumb: s.thumb, ...(s.room && { room: [0, 1, 2, 3].map(i => num(s.room[i], -1e4, 1e4)) }), ...(s.edge?.length > 2 && s.edge.length <= 2000 && { edge: s.edge.map(([x, y]) => [num(x, -1e5, 1e5), num(y, -1e5, 1e5)]) }), ...(s.hide?.length && s.hide.length <= 200 && { hide: s.hide.map(b => [0, 1, 2, 3].map(i => num(b[i], -1e5, 1e5))) }),
      measures: s.measures.map(m => ({ label: str(m.label, 60), a: pt(m.a), b: pt(m.b), ...(m.a2 && { a2: pt(m.a2) }), ...(m.b2 && { b2: pt(m.b2) }), ...(m.lost && { lost: true }), ...(m.sheet && { sheet: Object.values(MARKERS).find(q => q.board === m.sheet).board }), stereo: m.stereo === true, offset: num(m.offset, -1e5, 1e5), ...(m.offsetB != null && { offsetB: num(m.offsetB, -1e5, 1e5) }), ...(m.code && { code: /^[a-z]+\.[a-zA-Z]+$/.exec(m.code)[0] }), ...(m.on && { on: one(m.on, SURFACE) }), ...(m.near && { near: [num(m.near[0], -1e4, 1e4), num(m.near[1], 0, 1e4)] }), ...(m.furs && { furs: [0, 1].map(i => num(m.furs[i], 0, 200)) }), ...(m.seen && { seen: Object.fromEntries(['a', 'b'].filter(e => m.seen[e]).map(e => [e, one(m.seen[e], UNSEEN)])) }),
        ...(m.mm != null && { mm: num(m.mm, 0, 1e6), margin: num(m.margin, 0, 1e6), ...(m.by && { by: basisOf(m.by) }) }), ...(m.was?.length && { was: m.was.slice(0, KEEP).map(w => ({ mm: num(w.mm, 0, 1e6), margin: num(w.margin, 0, 1e6), at: num(w.at, 0, 1e14), why: one(w.why, CHANGED), ...(w.by && { by: basisOf(w.by) }) })) }), ...(m.offsetErr != null && { offsetErr: num(m.offsetErr, 0, 1e4) }) })) };
    refresh(pet.shots[k]);
  }
  return pet;
}
// A photo from a backup counts only if it is the very file its marker positions were read from; without a fingerprint, if it opens at the same size.
async function picture(b, { w, h, sha: sum }) {
  try { if (!/^image\/(jpeg|png)$/.test(b.type) || (sum && await sha(b) !== sum)) return null; const c = await photoCanvas(b), ok = c.width === w && c.height === h; c.width = 0; return ok ? b : null; } catch { return null; }
}
// { version, pets, sum, keys, photo(key) } of a backup file of any version. Throws when it is not one, or not all of it is there.
async function readBackup(file) {
  const head = await file.slice(0, 40).text(), [line, size] = new RegExp(`^${SAVED}(\\d+)\\n`).exec(head) || [];
  if (line) {
    const start = line.length + +size, data = JSON.parse(await file.slice(line.length, start).text()), at = new Map(); let end = start;
    for (const [key, type, bytes] of data.photos) { if (!(bytes >= 0) || at.has(key)) throw 0; at.set(key, [end, end += bytes, type]); } if (end !== file.size) throw 0;
    return { version: 3, pets: data.pets, sum: data.sum, papers: data.papers, papersSum: data.papersSum, keys: [...at.keys()], photo: async key => { const p = at.get(key); return p && file.slice(...p); } };
  }
  if (/^pet-measure-2 \d/.test(head)) return { version: 99 };
  const data = JSON.parse(await file.text()), photos = data.photos || {}; if (!/^pet-measure(-2)?$/.test(data.app)) throw 0;
  return { ...data, version: data.app === { 1: 'pet-measure', 2: 'pet-measure-2' }[data.version] ? data.version : 99, keys: Object.keys(photos), photo: async key => (/^data:image\/(jpeg|png);base64,/.test(photos[key]) ? (await fetch(photos[key])).blob() : null) };
}
// Version 2 goes by another app name: the first release never looks at the version, and would take such a file and drop what it does not know.
async function restore(file) {
  await busy('กำลังนำเข้า…', async () => {
    let data, pets, sheets = [];
    try { data = await readBackup(file); pets = data.version <= 3 && data.pets.map(cleanPet); if (pets && data.sum !== (data.version > 1 ? await sha(JSON.stringify(data.pets)) : undefined)) throw 0; if (pets && new Set(pets.map(p => p.id)).size < pets.length) throw 0; if (pets && data.papers) { if (await sha(JSON.stringify(data.papers)) !== data.papersSum) throw 0; sheets = data.papers.map(cleanPaper); } } catch { throw new Error('ไฟล์นี้ไม่ใช่ไฟล์สำรองของแอป หรือไฟล์เสียหาย ข้อมูลเดิมไม่ถูกแตะ'); }
    if (!pets) throw new Error('ไฟล์สำรองนี้มาจากแอปรุ่นอื่น อัปเดตแอปแล้วลองใหม่ ข้อมูลเดิมไม่ถูกแตะ');
    const have = new Map((await allPets()).map(p => [p.id, p])), same = pets.filter(p => have.has(p.id)), said = []; let done = 0;
    if (same.length && !confirm(`มี ${same.map(p => { const gone = Object.entries(have.get(p.id).shots).filter(([k, s]) => isKey(k) && (!p.shots[k] || (s.second && !p.shots[k].second))); return p.name + (gone.length ? ` (ในไฟล์ไม่มี${gone.map(([k]) => (p.shots[k] ? 'รูปที่ 2 ของ' : '') + nameOf(k)).join(', ')} ของในเครื่องจะถูกลบ)` : ''); }).join(', ')} ในเครื่องแล้ว แทนที่ด้วยข้อมูลจากไฟล์สำรองไหม`)) pets = pets.filter(p => !have.has(p.id));
    for (const p of pets) {
      const files = [], lost = [], asked = new Set();
      for (const k in p.shots) for (const i of [0, 1]) {
        const q = i ? p.shots[k].second : p.shots[k], at = photoKey(p.id, k, i); if (!q) continue; asked.add(at);
        const b = (data.version === 1 || q.sha) && await data.photo(at).then(b => b && picture(b, q)); if (b) { files.push([at, await pack(b)]); continue; }
        lost.push(`${nameOf(k)}รูปที่ ${i + 1}`); // the record stays: its numbers came from this photo and hold without the file
      }
      // the other way round: a photo, or spots marked in one, without the record that says how it was taken
      for (const at of data.keys) if (at.startsWith(p.id + '/') && !asked.has(at)) lost.push(`ข้อมูลของรูป ${at.slice(p.id.length + 1)} `);
      for (const k in p.shots) if (!p.shots[k].second && p.shots[k].measures.some(m => m.a2 || m.b2)) lost.push(`ข้อมูลของ${nameOf(k)}รูปที่ 2`);
      if (lost.length) said.push(`${p.name}: ในไฟล์สำรองไม่มี${lost.join(', ')} เปิดไม่ได้ หรือไม่ใช่รูปที่ใช้วัด ${have.has(p.id) ? 'จึงเก็บข้อมูลเดิมในเครื่องไว้ ไม่ได้แทนที่' : 'นำเข้าส่วนที่เหลือพร้อมค่าที่วัดไว้'}`);
      if (lost.length && have.has(p.id)) continue; // never trade a complete profile for an incomplete one
      try { await write({ id: p.id, rev: have.has(p.id) ? have.get(p.id).rev || 0 : undefined }, p, photos => { for (const k of new Set([...Object.keys(VIEWS), ...Object.keys(have.get(p.id)?.shots || {})])) for (const i of [0, 1]) photos.delete(photoKey(p.id, k, i)); files.forEach(([at, b]) => photos.put(b, at)); }); done++; }
      catch (e) { said.push(`หยุดที่ ${p.name}: ${e.message} ตัวนี้และตัวถัดไปยังเป็นข้อมูลเดิม`); break; }
    }
    let n = 0; try { n = addPapers(sheets); } catch (e) { said.push(`เก็บขนาดแผ่นที่วัดไว้ไม่ได้: ${e.message}`); }
    await home(); tell(said.length ? 'นำเข้าได้ไม่ครบ' : 'นำเข้าแล้ว', [`นำเข้า ${done} ตัว`, n && `แผ่นที่วัดไว้ ${n} ใบ ก่อนถ่ายครั้งต่อไปดูใน “แผ่นที่พิมพ์ไว้” ว่าเลือกใบที่ใช้จริง`, ...said].filter(Boolean).join(' / '));
  });
}

// ---------- routes: #/petId/view ----------
async function route() {
  const [, id, key] = location.hash.split('/');
  try { await (id && key === 'work' ? workScreen(id) : id && key === 'list' ? listScreen(id) : id && key && isKey(key) ? measureScreen(id, key) : id ? petScreen(id) : home()); }
  catch (e) { console.error(e); show(el('main', { className: 'wrap' }, el('h1', {}, 'เปิดหน้านี้ไม่ได้'), el('p', {}, e.message))); }
}
// Coming from the release before this one, its offline copy can be replaced file by file and leave a mixture for a moment.
// ponytail: only for that one step up; later releases arrive whole (see sw.js), so this check can go once nobody has the old one.
const whole = typeof value === 'function' && typeof inPicture === 'function', begin = () => { addEventListener('hashchange', route); route(); };
const partly = () => show(el('main', { className: 'wrap' }, el('h1', {}, 'กำลังอัปเดตแอป'), el('p', {}, 'ต่ออินเทอร์เน็ตแล้วรอสักครู่ แอปจะเปิดเองเมื่อได้ไฟล์ครบ รูปและค่าที่วัดยังอยู่ครบ'), button('ลองใหม่', () => location.reload(), 'main')));
if (!whole) partly(); else if (typeof workScreen === 'function') begin(); else document.head.append(el('script', { src: 'work.js', onload: begin, onerror: partly })); // the page of that release does not ask for work.js
if ('serviceWorker' in navigator && isSecureContext) {
  const sw = navigator.serviceWorker;
  sw.addEventListener('message', e => e.data === 'busy' && tell('ยังอัปเดตไม่ได้', 'ปิดแท็บหรือหน้าต่างอื่นของแอปนี้ก่อน แล้วลองใหม่'));
  sw.register('sw.js').then(r => {
    const take = () => { sw.addEventListener('controllerchange', () => location.reload(), { once: true }); r.waiting?.postMessage('activate'); };
    const ready = () => { if (!r.waiting || !sw.controller) return; if (!whole) return take(); news.hidden = false; news.className = 'row'; news.replaceChildren(el('p', { className: 'note' }, 'มีแอปรุ่นใหม่พร้อมใช้'), button('อัปเดตเลย', take)); };
    const watch = () => r.installing?.addEventListener('statechange', ready); ready(); watch(); r.addEventListener('updatefound', watch);
  }).catch(console.warn);
}
