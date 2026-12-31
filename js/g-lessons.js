// Lộ trình guitar. Bước: read đọc · tune lên dây · find tìm nốt trên cần đàn · chord tập một hợp âm · play tập theo bài · song bài hát
const P = (song, mode, rate, text) => ({ k: 'play', song, mode, rate, text });
export const GCHAPTERS = [
  { title: 'Làm quen với guitar', sub: 'Cầm đàn đúng, lên dây chuẩn và đọc được tab.', lessons: [
    { id: 'g-1-1', title: 'Cầm đàn và hai bàn tay', min: 5, steps: [
      { k: 'read', h: 'Các phần của cây đàn', fig: 'parts', t: ['Tay trái bấm dây trên cần đàn, tay phải gảy ở lỗ thoát âm. Các thanh kim loại nằm ngang cần gọi là phím, khoảng giữa hai phím gọi là ngăn.', 'Ngăn 1 nằm sát đầu đàn. Càng đi về phía thùng đàn, âm càng cao.'] },
      { k: 'read', h: 'Ngồi và giữ đàn', t: ['Ngồi thẳng ở nửa trước của ghế, đặt eo đàn lên đùi phải, lưng đàn áp nhẹ vào bụng. Cẳng tay phải tì lên cạnh trên của thùng đàn để giữ đàn đứng yên.', 'Tay trái không đỡ cần đàn. Ngón cái đặt sau cần, bốn ngón còn lại cong tròn và bấm bằng đầu ngón.', 'Bài học này viết cho người cầm đàn thuận tay phải. Nếu bạn dùng đàn tay trái, hãy đổi vai trò hai tay.'] },
      { k: 'read', h: 'Số ngón tay của guitar khác piano', fig: 'fingers', t: ['Tay trái: ngón trỏ là 1, giữa là 2, áp út là 3, út là 4. Ngón cái không đánh số.', 'Tay phải dùng chữ cái: p là ngón cái, i là trỏ, m là giữa, a là áp út.', 'Bấm sát phía sau thanh phím, không đè lên thanh phím. Bấm vừa đủ để dây kêu rõ. Vài tuần đầu đau đầu ngón tay là bình thường, đau cổ tay thì phải dừng nghỉ.'] },
    ] },
    { id: 'g-1-2', title: 'Sáu dây và cách lên dây', min: 8, steps: [
      { k: 'read', h: 'Đếm từ dây nhỏ nhất', t: ['Dây 1 là dây nhỏ nhất, nằm gần sàn nhà nhất khi bạn ôm đàn. Dây 6 to nhất và trầm nhất, nằm gần mặt bạn nhất.', 'Từ dây 6 đến dây 1, các dây buông là: Mi, La, Rê, Sol, Si, Mi.', 'Hình cần đàn trong phần mềm đặt dây 1 ở trên, giống cách in của mọi bản tab. Hãy tưởng tượng bạn đặt đàn nằm ngửa trên đùi rồi nhìn xuống.'], board: 1 },
      { k: 'find', h: 'Gảy đúng dây được gọi tên', text: 'Chạm vào vùng gảy bên phải, hoặc gảy đàn thật khi đã bật micro.', list: [[6, 0], [1, 0], [5, 0], [2, 0], [4, 0], [3, 0]] },
      { k: 'tune', h: 'Lên dây', text: 'Đàn chưa chuẩn thì bấm đúng vẫn nghe sai, nên hãy lên dây trước mỗi buổi tập.' },
    ] },
    { id: 'g-1-3', title: 'Đọc tab', min: 8, steps: [
      { k: 'read', h: 'Sáu dòng là sáu dây, con số là số ngăn', t: ['Trên tab, dòng trên cùng là dây 1, dòng dưới cùng là dây 6. Số 3 trên dòng thứ hai nghĩa là bấm dây 2 ở ngăn 3 rồi gảy. Số 0 là gảy dây buông.', 'Trong màn tập, các con số chạy từ phải sang trái. Khi số chạm vạch đỏ thì gảy. Cần đàn bên dưới chỉ chỗ đặt ngón, chữ số trong chấm xanh là số ngón tay trái.'], fig: 'tab' },
      { k: 'find', h: 'Tìm vị trí trên cần đàn', text: 'Tay trái bấm đúng ngăn, tay phải gảy đúng dây.', list: [[2, 1], [1, 3], [3, 2], [5, 3], [4, 2], [6, 3]], blind: 1 },
      P('gx-buong', 'wait', 0.8, 'Gảy sáu dây buông. Máy đứng chờ tới khi bạn gảy đúng.'),
    ] },
  ] },
  { title: 'Những nốt đầu tiên', sub: 'Chơi giai điệu trên hai dây nhỏ và gam Đô trưởng.', lessons: [
    { id: 'g-2-1', title: 'Mi, Fa, Sol trên dây 1', min: 10, steps: [
      { k: 'read', h: 'Ba nốt trên dây 1', t: ['Dây 1 buông là Mi. Ngón 1 bấm ngăn 1 là Fa, ngón 3 bấm ngăn 3 là Sol.', 'Tay phải gảy luân phiên hai ngón i và m, hoặc dùng phím gảy. Đặt ngón tay trái xong rồi mới gảy.'], board: 1, dots: [[1, 1], [1, 3]] },
      P('gx-day1', 'wait', 0.8, 'Gảy từng nốt. Chưa cần đúng nhịp.'), P('gx-day1', 'tempo', 0.8, 'Lần này nhạc không chờ. Nghe bốn tiếng gõ rồi vào.'),
    ] },
    { id: 'g-2-2', title: 'Si, Đô, Rê trên dây 2', min: 12, steps: [
      { k: 'read', h: 'Ba nốt trên dây 2', t: ['Dây 2 buông là Si. Ngón 1 bấm ngăn 1 là Đô, ngón 3 bấm ngăn 3 là Rê.', 'Khoảng cách ngón giống hệt dây 1, nên bạn chỉ cần dời tay lên một dây.'], board: 1, dots: [[2, 1], [2, 3]] },
      P('gx-day2', 'wait', 0.8, 'Bài này có một nốt Mi trên dây 1 ở gần cuối.'), P('g-mary', 'wait', 0.8, 'Bài hát đầu tiên của bạn, chỉ dùng dây 1 và dây 2.'), P('g-mary', 'tempo', 0.75, 'Chơi lại theo nhịp.'),
    ] },
    { id: 'g-2-3', title: 'Khúc ca niềm vui', min: 15, steps: [P('g-niem-vui', 'demo', 1, 'Nghe trước một lượt, mắt theo các con số.'), P('g-niem-vui', 'wait', 0.8, 'Tập từng nốt.'), P('g-niem-vui', 'tempo', 0.75, 'Chơi theo nhịp.')] },
    { id: 'g-2-4', title: 'Gam Đô trưởng', min: 12, steps: [
      { k: 'read', h: 'Từ dây 5 xuống dây 2', t: ['Gam Đô trưởng bắt đầu ở dây 5 ngăn 3 và kết thúc ở dây 2 ngăn 1.', 'Quy tắc dễ nhớ: ngăn nào ngón nấy. Ngăn 1 dùng ngón 1, ngăn 2 dùng ngón 2, ngăn 3 dùng ngón 3.'], board: 1, dots: [[5, 3], [4, 2], [4, 3], [3, 2], [2, 1]] },
      P('gx-gam-do', 'wait', 0.8, 'Đi lên rồi đi xuống.'), P('gx-gam-do', 'tempo', 0.8, 'Chơi đều theo nhịp.'),
    ] },
  ] },
  { title: 'Hợp âm mở', sub: 'Bảy hợp âm đủ để đệm rất nhiều bài hát.', lessons: [
    { id: 'g-3-1', title: 'Hợp âm Em', min: 10, steps: [
      { k: 'read', h: 'Đọc sơ đồ hợp âm', chords: ['Em'], t: ['Sơ đồ vẽ cần đàn dựng đứng: vạch dọc bên trái là dây 6, bên phải là dây 1. Chấm đen là chỗ bấm, số trong chấm là số ngón.', 'Vòng tròn ở trên là dây buông có gảy, dấu x là dây không gảy.', 'Quạt xuống là quạt từ dây to về dây nhỏ. Vì tab đặt dây nhỏ ở trên, mũi tên quạt xuống lại chỉ lên phía trên. Hãy đi theo mũi tên là đúng.'] },
      { k: 'chord', chord: 'Em', text: 'Đặt ngón 2 và 3 ở ngăn 2, dây 5 và dây 4. Quạt xuống cả sáu dây.' },
      P('gx-em', 'wait', 0.8, 'Quạt xuống theo mũi tên.'), P('gx-em', 'tempo', 0.8, 'Quạt theo nhịp, cổ tay thả lỏng.'),
    ] },
    { id: 'g-3-2', title: 'Hợp âm Am và đổi hợp âm', min: 12, steps: [
      { k: 'chord', chord: 'Am', text: 'Ngón 2 và 3 ở ngăn 2, dây 4 và dây 3. Ngón 1 ở ngăn 1, dây 2. Không gảy dây 6.' },
      { k: 'read', h: 'Mẹo đổi từ Em sang Am', chords: ['Em', 'Am'], t: ['Ngón 2 và 3 giữ nguyên hình dạng, cùng dời xuống một dây rồi thêm ngón 1.', 'Nhấc cả hai ngón cùng lúc và đặt cùng lúc. Tập đổi thật chậm cho sạch tiếng, tốc độ sẽ tự đến.'] },
      P('gx-em-am', 'wait', 0.8, 'Đổi hợp âm xong rồi mới quạt.'), P('gx-em-am', 'tempo', 0.7, 'Đổi hợp âm theo nhịp.'),
    ] },
    { id: 'g-3-3', title: 'Hợp âm A, D và E', min: 15, steps: [
      { k: 'chord', chord: 'A', text: 'Ba ngón xếp hàng trong ngăn 2, trên dây 4, 3 và 2. Không gảy dây 6.' }, { k: 'chord', chord: 'D', text: 'Ngón 1 ở dây 3, ngón 2 ở dây 1, đều ngăn 2. Ngón 3 ở dây 2, ngăn 3. Chỉ gảy bốn dây nhỏ.' },
      P('gx-a-d', 'wait', 0.8, 'Đổi giữa A và D.'), { k: 'chord', chord: 'E', text: 'Giống hình Am nhưng dời lên một dây. Gảy cả sáu dây.' }, P('gx-e-a', 'wait', 0.8, 'Đổi giữa A và E.'), P('gx-e-a', 'tempo', 0.7, 'Đổi theo nhịp.'), P('gd-buom', 'tempo', 0.8, 'Đệm bài hát đầu tiên: máy chơi giai điệu, bạn quạt hai hợp âm A và E.'),
    ] },
    { id: 'g-3-4', title: 'Hợp âm G và C', min: 15, steps: [
      { k: 'chord', chord: 'G', text: 'Ngón 2 ở dây 6 ngăn 3, ngón 1 ở dây 5 ngăn 2, ngón 3 ở dây 1 ngăn 3.' }, { k: 'chord', chord: 'C', text: 'Ngón 3 ở dây 5 ngăn 3, ngón 2 ở dây 4 ngăn 2, ngón 1 ở dây 2 ngăn 1. Không gảy dây 6.' },
      P('gx-g-c', 'wait', 0.8, 'Cặp đổi khó nhất của người mới. Cứ từ từ.'), P('gx-g-c', 'tempo', 0.7, 'Đổi theo nhịp.'), P('gd-niem-vui', 'tempo', 0.7, 'Đệm Khúc ca niềm vui bằng G và D.'),
    ] },
  ] },
  { title: 'Quạt điệu và đệm hát', sub: 'Quạt lên xuống đều tay, đệm trọn bài hát.', lessons: [
    { id: 'g-4-1', title: 'Quạt xuống và lên', min: 12, steps: [
      { k: 'read', h: 'Tay phải như quả lắc', t: ['Mỗi phách tay đi xuống một lần và đi lên một lần. Đếm "một và hai và ba và bốn và": số thì xuống, chữ "và" thì lên.', 'Khi quạt lên chỉ cần chạm ba đến bốn dây nhỏ.'] },
      P('gx-xl', 'wait', 0.8, 'Theo chiều mũi tên.'), P('gx-xl', 'tempo', 0.7, 'Giữ tay chạy đều.'),
    ] },
    { id: 'g-4-2', title: 'Điệu quạt thông dụng', min: 15, steps: [
      { k: 'read', h: 'Xuống, xuống lên, lên xuống lên', t: ['Đây là điệu dùng được cho rất nhiều bài nhịp bốn bốn: phách 1 xuống, phách 2 xuống lên, đầu phách 3 bỏ trống, rồi lên, và phách 4 xuống lên.', 'Ở đầu phách 3, tay vẫn đi xuống nhưng không chạm dây. Nhờ vậy nhịp không bị vấp.'] },
      P('gx-pop', 'wait', 0.8, 'Tập đúng thứ tự trước.'), P('gx-pop', 'tempo', 0.7, 'Vào nhịp.'),
    ] },
    { id: 'g-4-3', title: 'Vòng G, Em, C, D', min: 15, steps: [P('gx-vong', 'wait', 0.8, 'Bốn hợp âm này có trong rất nhiều bài hát phổ biến.'), P('gx-vong', 'tempo', 0.7, 'Đổi hợp âm theo nhịp.'), P('gd-chuong', 'tempo', 0.7, 'Đệm Chuông ngân vang.')] },
    { id: 'g-4-4', title: 'Điệu valse', min: 15, steps: [
      { k: 'read', h: 'Bùm, chát, chát', t: ['Nhịp ba bốn có ba phách: phách 1 gảy dây trầm của hợp âm, phách 2 và 3 quạt nhẹ.', 'Dây trầm của G và Em là dây 6, của Am, A và C là dây 5, của D là dây 4.'] },
      P('gd-dem-thanh', 'wait', 0.8, 'Gảy dây trầm rồi quạt hai lần.'), P('gd-dem-thanh', 'tempo', 0.7, 'Đệm theo giai điệu.'),
    ] },
  ] },
  { title: 'Rải ngón và bước tiếp', sub: 'Gảy từng dây của hợp âm và làm quen hợp âm chặn.', lessons: [
    { id: 'g-5-1', title: 'Bốn ngón p, i, m, a', min: 12, steps: [
      { k: 'read', h: 'Mỗi ngón giữ một dây', fig: 'fingers', t: ['Ngón p lo ba dây trầm 6, 5, 4. Ngón i giữ dây 3, ngón m giữ dây 2, ngón a giữ dây 1.', 'Đặt sẵn cả bốn ngón lên dây rồi gảy lần lượt. Bàn tay đứng yên, chỉ ngón tay chuyển động.'] },
      P('gx-rai', 'wait', 0.8, 'Rải trên thế Em.'), P('gx-rai', 'tempo', 0.8, 'Rải đều theo nhịp.'),
    ] },
    { id: 'g-5-2', title: 'Rải và đổi hợp âm', min: 15, steps: [P('gx-rai-4', 'wait', 0.8, 'Chuẩn bị ngón tay trái khi tay phải đang gảy những nốt cuối.'), P('gx-rai-4', 'tempo', 0.7, 'Giữ các nốt đều nhau.')] },
    { id: 'g-5-3', title: 'Ngôi nhà mặt trời mọc', min: 25, steps: [{ k: 'chord', chord: 'Fmaj7', text: 'Bản dễ của hợp âm Fa. Chỉ gảy bốn dây nhỏ.' }, P('gr-rung', 'demo', 1, 'Nghe mẫu một lượt.'), P('gr-rung', 'wait', 0.8, 'Tập từng nốt.'), P('gr-rung', 'tempo', 0.7, 'Chơi theo nhịp.')] },
    { id: 'g-5-4', title: 'Hợp âm chặn Fa', min: 15, steps: [
      { k: 'read', h: 'Một ngón giữ cả sáu dây', chords: ['Fmaj7', 'F'], t: ['Nằm nghiêng ngón 1 sát thanh phím, dùng cạnh ngón chứ không dùng phần thịt mềm. Ngón cái đặt giữa lưng cần để tạo lực kẹp.', 'Ai cũng mất vài tuần tới vài tháng để hợp âm này kêu rõ. Mỗi ngày tập hai phút là đủ, đừng cố khi đã mỏi.'] },
      { k: 'chord', chord: 'F', text: 'Ngón 1 chặn ngăn 1, ngón 2 dây 3 ngăn 2, ngón 3 và 4 ở ngăn 3.' }, P('gx-f', 'wait', 0.8, 'Từ C sang Fa bản dễ, rồi sang Fa chặn.'),
      { k: 'read', h: 'Tự học bài mới', t: ['Tìm hợp âm của bài hát bạn thích, tra cách bấm trong mục Hợp âm, rồi tập đổi từng cặp hợp âm đứng cạnh nhau.', 'Khi đổi đã êm, thêm điệu quạt, sau cùng mới hát theo.'] },
    ] },
  ] },
];
export const GLESSONS = GCHAPTERS.flatMap((c, ci) => c.lessons.map((l, li) => ({ ...l, no: `${ci + 1}.${li + 1}`, chapter: c.title })));
