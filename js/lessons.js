// Lộ trình học. Mỗi bài gồm các bước:
//  read: đọc và xem hình · find: tìm phím theo tên · quiz: đọc nốt trên khuông · play: đánh theo bài
import { hands, posture, values } from './figures.js';
const P = (song, hand, mode, rate, text) => ({ k: 'play', song, hand, mode, rate, text });

export const CHAPTERS = [
  { title: 'Làm quen với đàn', sub: 'Ngồi đúng, đặt tay đúng và gọi tên được mọi phím trắng.', lessons: [
    { id: 'bai-1-1', title: 'Tư thế ngồi và bàn tay', min: 5, steps: [
      { k: 'read', h: 'Ngồi thế nào cho đúng', fig: posture, t: ['Ngồi nửa trước của ghế, đối diện phím Đô giữa đàn. Lưng thẳng tự nhiên, vai thả lỏng.', 'Chỉnh ghế sao cho cẳng tay song song với mặt phím và khuỷu tay hơi đưa ra trước thân người.', 'Nếu thấy mỏi vai hoặc cổ tay thì dừng lại, buông tay xuống và lắc nhẹ. Tiếng đàn đẹp đến từ cánh tay thả lỏng.'] },
      { k: 'read', h: 'Khum tay như đang úp lên quả cam', fig: hands, t: ['Các ngón tay cong tròn, chạm phím bằng đầu ngón. Ngón cái chạm phím bằng cạnh ngoài, gần góc móng.', 'Cổ tay ngang với mu bàn tay, không gồng lên cũng không sụp xuống.', 'Mỗi ngón có một số: ngón cái là 1, ngón út là 5, giống nhau ở cả hai tay. Số trên bản nhạc và trên phím sáng trong phần mềm là số ngón này.'] },
      { k: 'find', h: 'Thử chạm phím', text: 'Đặt bàn tay phải lên đàn, bấm nhẹ vài phím bất kỳ. Nghe tiếng ngân cho tới khi bạn nhấc tay.', any: 6 },
    ] },
    { id: 'bai-1-2', title: 'Phím đen là bản đồ', min: 5, steps: [
      { k: 'read', h: 'Nhìn phím đen để biết mình ở đâu', t: ['Phím đen xếp thành nhóm hai phím, rồi nhóm ba phím, lặp lại suốt cây đàn.', 'Càng sang phải âm càng cao, càng sang trái âm càng trầm.'], keys: { 61: '', 63: '', 66: '', 68: '', 70: '' }, range: [60, 71] },
      { k: 'find', h: 'Tìm nhóm hai phím đen', text: 'Bấm cả hai phím đen của nhóm này.', set: [61, 63], range: [60, 71], hide: true },
      { k: 'find', h: 'Tìm nhóm ba phím đen', text: 'Bấm cả ba phím đen của nhóm này.', set: [66, 68, 70], range: [60, 71], hide: true },
    ] },
    { id: 'bai-1-3', title: 'Tìm nốt Đô', min: 5, steps: [
      { k: 'read', h: 'Đô nằm ngay bên trái nhóm hai phím đen', t: ['Tìm một nhóm hai phím đen. Phím trắng sát bên trái nhóm đó là Đô.', 'Đô nằm gần chính giữa đàn gọi là Đô giữa. Đây là phím mốc của bạn.'], keys: { 60: '' } },
      { k: 'find', h: 'Bấm tất cả các nốt Đô', text: 'Trên đoạn bàn phím này có ba nốt Đô.', set: [48, 60, 72], range: [48, 76], hide: true },
    ] },
    { id: 'bai-1-4', title: 'Bảy nốt Đô Rê Mi Fa Sol La Si', min: 8, steps: [
      { k: 'read', h: 'Bảy tên nốt lặp lại mãi', t: ['Từ Đô đi sang phải lần lượt là Rê, Mi, Fa, Sol, La, Si, rồi lại Đô.', 'Nhạc quốc tế viết bằng chữ cái: Đô là C, Rê là D, Mi là E, Fa là F, Sol là G, La là A, Si là B. Bạn đổi cách ghi trong phần Cài đặt.'], keys: { 60: '', 62: '', 64: '', 65: '', 67: '', 69: '', 71: '' } },
      { k: 'find', h: 'Đô, Rê, Mi', text: 'Bấm phím có tên này.', seq: [60, 62, 64, 62, 60, 64], hide: true },
      { k: 'find', h: 'Fa, Sol, La, Si', text: 'Mẹo: Fa nằm ngay bên trái nhóm ba phím đen.', seq: [65, 67, 69, 71, 67, 65, 71], hide: true },
      { k: 'find', h: 'Trộn cả bảy nốt', text: 'Bấm phím có tên này, ở quãng nào cũng được.', random: 10, hide: true },
    ] },
  ] },
  { title: 'Tay phải biết hát', sub: 'Đọc khuông nhạc khóa Sol, giữ đều phách và đánh trọn hai bài.', lessons: [
    { id: 'bai-2-1', title: 'Ba ngón đầu tiên', min: 8, steps: [
      { k: 'read', h: 'Đặt ngón 1 lên Đô giữa', t: ['Ngón 1 ở Đô, ngón 2 ở Rê, ngón 3 ở Mi. Ngón 4 và 5 nằm sẵn trên Fa và Sol.', 'Thanh màu rơi xuống báo phím sắp bấm. Khi thanh chạm bàn phím thì bấm, giữ cho đến khi thanh trôi hết rồi mới nhấc.'], keys: { 60: 1, 62: 2, 64: 3 } },
      P('bt-dorimi', 'R', 'wait', 0.8, 'Bản nhạc sẽ đứng chờ tới khi bạn bấm đúng. Không cần vội.'),
      P('bt-dorimi', 'R', 'tempo', 0.8, 'Lần này nhạc không chờ. Nghe bốn tiếng gõ rồi vào.'),
    ] },
    { id: 'bai-2-2', title: 'Khuông nhạc và khóa Sol', min: 8, steps: [
      { k: 'read', h: 'Năm dòng kẻ, đếm từ dưới lên', t: ['Nốt nằm trên dòng kẻ hoặc trong khe. Lên một bậc trên khuông là sang phải một phím trắng.', 'Khóa Sol cuộn quanh dòng thứ hai, và nốt trên dòng đó là Sol. Đô giữa nằm dưới khuông, có một dòng kẻ phụ xuyên qua.', 'Nốt nằm trên năm dòng từ dưới lên: Mi, Sol, Si, Rê, Fa. Trong bốn khe: Fa, La, Đô, Mi.'], sheet: { R: 'C4q1 D4q2 E4q3 F4q4 | G4q5 F4q4 E4q3 D4q2' } },
      { k: 'quiz', h: 'Đọc nốt từ Đô đến Sol', clef: 'G', pool: [60, 62, 64, 65, 67], n: 10 },
    ] },
    { id: 'bai-2-3', title: 'Nốt tròn, trắng, đen', min: 8, steps: [
      { k: 'read', h: 'Hình nốt cho biết ngân bao lâu', fig: values, t: ['Phách là nhịp đập đều như bước chân. Nhịp 4/4 có bốn phách trong một ô, đếm một, hai, ba, bốn.', 'Khi tập, hãy đếm thành tiếng. Đây là thói quen quan trọng nhất của người mới học.'] },
      P('bt-truongdo', 'R', 'demo', 1, 'Nghe mẫu một lượt và đếm theo.'),
      P('bt-truongdo', 'R', 'tempo', 1, 'Chỉ dùng ngón 3 trên phím Mi. Tập trung vào nhịp.'),
    ] },
    { id: 'bai-2-4', title: 'Đủ năm ngón', min: 10, steps: [
      { k: 'read', h: 'Mỗi ngón giữ một phím', t: ['Ngón 1 đến ngón 5 đặt trên Đô, Rê, Mi, Fa, Sol và không rời vị trí.', 'Ngón 4 và 5 yếu hơn nên dễ đánh nhỏ. Đánh chậm và nghe sao cho năm tiếng to bằng nhau.'], keys: { 60: 1, 62: 2, 64: 3, 65: 4, 67: 5 } },
      P('bt-5ngon', 'R', 'wait', 0.8, 'Nhấc ngón cũ đúng lúc ngón mới chạm phím để tiếng đàn nối liền.'),
      P('bt-5ngon', 'R', 'tempo', 0.8, 'Đánh theo nhịp.'),
    ] },
    { id: 'bai-2-5', title: 'Bài đầu tiên: Mary có chú cừu nhỏ', min: 10, steps: [
      P('mary', 'R', 'demo', 1, 'Nghe và hát theo tên nốt.'),
      P('mary', 'R', 'wait', 0.7, 'Tập chậm, nhìn bản nhạc nhiều hơn nhìn tay.'),
      P('mary', 'R', 'tempo', 0.8, 'Đánh theo nhịp.'),
    ] },
    { id: 'bai-2-6', title: 'Khúc ca niềm vui', min: 12, steps: [
      P('niem-vui-1', 'R', 'demo', 1, 'Giai điệu của Beethoven, chỉ dùng năm ngón bạn vừa học.'),
      P('niem-vui-1', 'R', 'wait', 0.7, 'Ô 4 và ô 8 kết khác nhau, để ý chỗ này.'),
      P('niem-vui-1', 'R', 'tempo', 0.8, 'Đánh theo nhịp.'),
      { k: 'quiz', h: 'Ôn đọc nốt khóa Sol', clef: 'G', pool: [60, 62, 64, 65, 67, 69, 71, 72], n: 10 },
    ] },
  ] },
  { title: 'Tay trái vào cuộc', sub: 'Đọc khóa Fa và cho tay trái độc lập như tay phải.', lessons: [
    { id: 'bai-3-1', title: 'Khóa Fa', min: 8, steps: [
      { k: 'read', h: 'Khuông dưới dành cho tay trái', t: ['Hai dấu chấm của khóa Fa kẹp dòng thứ tư. Nốt trên dòng đó là Fa.', 'Đô của tay trái nằm ở khe thứ hai từ dưới lên, thấp hơn Đô giữa một quãng tám.'], sheet: { L: 'C3q5 D3q4 E3q3 F3q2 | G3q1 F3q2 E3q3 D3q4' } },
      { k: 'quiz', h: 'Đọc nốt khóa Fa', clef: 'F', pool: [48, 50, 52, 53, 55], n: 10 },
    ] },
    { id: 'bai-3-2', title: 'Năm ngón tay trái', min: 10, steps: [
      { k: 'read', h: 'Ngón út đứng ở Đô', t: ['Tay trái ngược với tay phải: ngón 5 ở Đô, ngón 1 ở Sol.', 'Tay trái thường chậm hơn ở người thuận tay phải. Cho nó tập nhiều gấp đôi, tốc độ bằng một nửa.'], keys: { 48: 5, 50: 4, 52: 3, 53: 2, 55: 1 }, hand: 'L', range: [43, 67] },
      P('bt-trai', 'L', 'wait', 0.8, 'Bấm đúng ngón ghi trên phím.'),
      P('bt-trai', 'L', 'tempo', 0.8, 'Đánh theo nhịp.'),
    ] },
    { id: 'bai-3-3', title: 'Bài cho tay trái: Bước chân', min: 8, steps: [
      P('bt-trai-bai', 'L', 'wait', 0.8, 'Đánh đều như bước đi.'),
      P('bt-trai-bai', 'L', 'tempo', 0.9, 'Đánh theo nhịp.'),
    ] },
  ] },
  { title: 'Hai tay cùng đàn', sub: 'Bước khó nhất của người mới. Tập từng tay thật chắc rồi mới ghép.', lessons: [
    { id: 'bai-4-1', title: 'Đi ngược chiều', min: 10, steps: [
      { k: 'read', h: 'Hai tay giữ thế năm ngón, đi đối xứng nhau', t: ['Khi hai tay đi ngược chiều, cả hai dùng cùng số ngón nên dễ hơn đi cùng chiều.', 'Đặt tay phải ở Đô giữa đến Sol (1–5), tay trái ở Đô thấp đến Sol (5–1). Bắt đầu cùng lúc bằng hai ngón cái: tay phải đi lên từ Đô, tay trái đi xuống từ Sol.'], keys: { 48: 5, 50: 4, 52: 3, 53: 2, 55: 1, 60: 1, 62: 2, 64: 3, 65: 4, 67: 5 }, range: [48, 72] },
      P('bt-nguoc', 'RL', 'wait', 0.7, 'Hai phím sáng cùng lúc thì bấm cùng lúc.'),
      P('bt-nguoc', 'RL', 'tempo', 0.8, 'Đánh theo nhịp.'),
    ] },
    { id: 'bai-4-2', title: 'Đi cùng chiều', min: 10, steps: [
      { k: 'read', h: 'Cùng nốt nhưng khác ngón', t: ['Tay phải đi ngón 1 đến 5 thì tay trái đi ngón 5 về 1.', 'Nếu rối, hãy tách tay: chỉ tay phải ba lần, chỉ tay trái ba lần, rồi mới ghép.'] },
      P('bt-songsong', 'RL', 'wait', 0.7, 'Đi thật chậm.'),
      P('bt-songsong', 'RL', 'tempo', 0.8, 'Đánh theo nhịp.'),
    ] },
    { id: 'bai-4-3', title: 'Ngôi sao lấp lánh', min: 15, steps: [
      P('ngoi-sao', 'R', 'wait', 0.8, 'Bàn tay mở rộng: ngón 4 với tới Sol, ngón 5 tới La. Cuối ô 2 nhấc nhẹ cổ tay về thế năm ngón.'),
      P('ngoi-sao', 'L', 'wait', 0.8, 'Tay trái đổi qua lại giữa Đô, Fa và Sol.'),
      P('ngoi-sao', 'RL', 'wait', 0.7, 'Ghép hai tay.'),
      P('ngoi-sao', 'RL', 'tempo', 0.8, 'Đánh theo nhịp.'),
    ] },
  ] },
  { title: 'Tiết tấu và hợp âm', sub: 'Chia phách làm đôi, bấm hợp âm ba nốt và tự đệm cho giai điệu.', lessons: [
    { id: 'bai-5-1', title: 'Nốt móc đơn và dấu chấm', min: 10, steps: [
      { k: 'read', h: 'Một phách chia làm hai', fig: values, t: ['Hai móc đơn bằng một nốt đen. Đếm một-và, hai-và, ba-và, bốn-và.', 'Dấu chấm làm nốt dài thêm một nửa. Đen chấm dôi ngân một phách rưỡi, theo sau thường là một móc đơn.'] },
      P('bt-moc', 'R', 'wait', 0.8, 'Đếm thành tiếng khi đánh.'),
      P('bt-moc', 'R', 'tempo', 0.8, 'Đánh theo nhịp.'),
    ] },
    { id: 'bai-5-2', title: 'Khúc ca niềm vui với hai tay', min: 15, steps: [
      P('niem-vui-2', 'L', 'wait', 1, 'Tay trái chỉ có hai nốt dài: Đô và Sol. Giữ đủ bốn phách.'),
      P('niem-vui-2', 'RL', 'wait', 0.7, 'Ghép hai tay, để ý tiết tấu đen chấm dôi và móc đơn ở ô 4 và ô 8.'),
      P('niem-vui-2', 'RL', 'tempo', 0.7, 'Đánh theo nhịp.'),
    ] },
    { id: 'bai-5-3', title: 'Kìa con bướm vàng', min: 15, steps: [
      P('buom-vang', 'R', 'wait', 0.8, 'Tay phải trước. Ô 7 dịch nhẹ xuống: ngón 4 ở Đô, ngón 1 ở Sol thấp.'),
      P('buom-vang', 'L', 'tempo', 0.8, 'Tay trái đều như tiếng chuông.'),
      P('buom-vang', 'RL', 'wait', 0.7, 'Ghép hai tay.'),
      P('buom-vang', 'RL', 'tempo', 0.8, 'Đánh theo nhịp.'),
    ] },
    { id: 'bai-5-4', title: 'Hợp âm Đô, Fa, Sol', min: 12, steps: [
      { k: 'read', h: 'Ba nốt vang lên như một', t: ['Hợp âm Đô trưởng gồm Đô, Mi, Sol. Hợp âm Fa trưởng gồm Fa, La, Đô. Hợp âm Sol trưởng gồm Sol, Si, Rê.', 'Để chuyển hợp âm mà tay ít di chuyển, ta đổi thứ tự các nốt, gọi là thể đảo. Ngón 5 chỉ nhích giữa Đô và Si.', 'Thả sức nặng cánh tay xuống phím, ba ngón chạm cùng lúc.'], keys: { 48: 5, 52: 3, 55: 1 }, hand: 'L', range: [43, 67] },
      P('bt-hopam', 'L', 'wait', 0.8, 'Rải từng nốt trước, rồi bấm cả ba cùng lúc.'),
      P('bt-hopam', 'L', 'tempo', 0.8, 'Đánh theo nhịp.'),
    ] },
    { id: 'bai-5-5', title: 'Chuông ngân vang', min: 15, steps: [
      P('chuong-ngan', 'R', 'wait', 0.7, 'Giai điệu chỉ nằm trong năm ngón.'),
      P('chuong-ngan', 'L', 'wait', 0.8, 'Chuẩn bị hợp âm kế tiếp trước khi nhấc tay.'),
      P('chuong-ngan', 'RL', 'wait', 0.6, 'Ghép hai tay.'),
      P('chuong-ngan', 'RL', 'tempo', 0.7, 'Đánh theo nhịp.'),
    ] },
    { id: 'bai-5-6', title: 'Dưới ánh trăng', min: 15, steps: [
      P('anh-trang', 'R', 'wait', 0.8, 'Ô 5 dịch bàn tay phải xuống thế Sol: ngón 5 ở Rê, ngón 1 ở Sol.'),
      P('anh-trang', 'RL', 'wait', 0.7, 'Tay phải hát, tay trái đệm nhẹ hơn.'),
      P('anh-trang', 'RL', 'tempo', 0.7, 'Đánh theo nhịp.'),
    ] },
  ] },
  { title: 'Kỹ thuật ngón', sub: 'Mười phút mỗi ngày trước khi vào bài. Chậm, đều, rõ tiếng.', lessons: [
    { id: 'bai-6-1', title: 'Luồn ngón và gam Đô trưởng', min: 12, steps: [
      { k: 'read', h: 'Ngón cái chui dưới lòng bàn tay', t: ['Gam có tám nốt mà tay chỉ có năm ngón. Đi lên, tay phải đánh 1 2 3 rồi luồn ngón 1 xuống dưới để bắt nốt Fa.', 'Đi xuống thì ngược lại: ngón 3 vắt qua ngón 1.', 'Cổ tay di chuyển ngang nhẹ nhàng, khuỷu tay không bật ra ngoài.'], keys: { 60: 1, 62: 2, 64: 3, 65: 1, 67: 2, 69: 3, 71: 4, 72: 5 } },
      P('bt-gam-phai', 'R', 'wait', 0.8, 'Để ý chỗ luồn ngón giữa Mi và Fa.'),
      P('bt-gam-trai', 'L', 'wait', 0.8, 'Tay trái: đánh 5 4 3 2 1 rồi ngón 3 vắt qua lên La.'),
      P('bt-gam-phai', 'R', 'tempo', 0.8, 'Đánh theo nhịp.'),
    ] },
    { id: 'bai-6-2', title: 'Dấu thăng và hóa biểu', min: 10, steps: [
      { k: 'read', h: 'Dấu ở đầu khuông có hiệu lực cả bài', t: ['Dấu thăng nâng nốt lên nửa cung, tức phím kề bên phải. Dấu giáng hạ nửa cung. Dấu bình trả nốt về bình thường.', 'Một dấu thăng ở đầu khuông nghĩa là mọi nốt Fa đều đánh Fa thăng. Đó là giọng Sol trưởng hoặc Mi thứ.'], keys: { 78: 4 }, range: [60, 84] },
      P('bt-gam-sol', 'R', 'wait', 0.8, 'Tay phải: bấm Fa thăng bằng ngón 4 thay cho Fa.'),
      P('bt-gam-sol-trai', 'L', 'wait', 0.8, 'Tay trái: đánh 5 4 3 2 1 rồi ngón 3 vắt lên Mi, ngón 2 bấm Fa thăng.'),
      P('bt-gam-sol', 'R', 'tempo', 0.8, 'Đánh gam Sol trưởng theo nhịp.'),
    ] },
    { id: 'bai-6-3', title: 'Bè đệm Alberti', min: 12, steps: [
      { k: 'read', h: 'Rải hợp âm theo thứ tự thấp, cao, giữa, cao', t: ['Mozart và nhiều tác giả thời Cổ điển dùng kiểu đệm này để tiếng đàn chảy liên tục.', 'Cổ tay xoay nhẹ theo ngón, đừng nhấc từng ngón riêng lẻ.'] },
      P('bt-alberti', 'L', 'wait', 0.8, 'Tay trái trước.'),
      P('bt-alberti', 'RL', 'wait', 0.7, 'Ghép hai tay.'),
      P('bt-alberti', 'RL', 'tempo', 0.8, 'Đánh theo nhịp.'),
    ] },
    { id: 'bai-6-4', title: 'Hanon số 1', min: 12, steps: [
      { k: 'read', h: 'Bài thể dục cho mười ngón', t: ['Hai tay đánh cùng nốt cách nhau một quãng tám: đi lên bốn ô rồi quay đầu đi xuống về Đô.', 'Tập ở tốc độ mà mọi nốt đều nhau. Nếu cẳng tay căng, giảm tốc độ hoặc nghỉ.'] },
      P('bt-hanon', 'R', 'wait', 0.6, 'Tay phải trước.'),
      P('bt-hanon', 'L', 'wait', 0.6, 'Tay trái.'),
      P('bt-hanon', 'RL', 'tempo', 0.6, 'Hai tay, chậm và đều.'),
    ] },
  ] },
  { title: 'Tác phẩm đầu tay', sub: 'Biết cách tự học một bản nhạc mới, từ bản nhạc của chính bạn.', lessons: [
    { id: 'bai-7-1', title: 'Cách luyện một bản nhạc mới', min: 5, steps: [
      { k: 'read', h: 'Quy trình luyện bài', t: ['Nhìn trước: giọng gì, nhịp mấy, chỗ nào khó nhất. Nghe mẫu một lượt.', 'Chia bài thành đoạn bốn ô nhịp. Mỗi đoạn tập tay phải, rồi tay trái, rồi ghép chậm hai tay, cuối cùng mới vào nhịp.', 'Chỗ sai thì tập riêng ô đó, không đánh lại từ đầu bài. Đúng ba lần liên tiếp mới đi tiếp.', 'Phần Luyện từng đoạn trong mục Bản nhạc sắp xếp sẵn quy trình này cho mọi bài, kể cả bài bạn tải lên.'] },
    ] },
    { id: 'bai-7-2', title: 'Menuet Sol trưởng (phần 1)', min: 30, steps: [{ k: 'song', song: 'minuet-sol', text: 'Tám ô đầu và tám ô sau gần giống nhau, chỉ khác phần kết. Học chắc tám ô đầu là bạn có gần cả phần 1.' }] },
    { id: 'bai-7-3', title: 'Für Elise', min: 30, steps: [{ k: 'song', song: 'fur-elise', text: 'Hai tay nối nhau như một dòng chảy: tay trái bắt đầu đúng lúc tay phải ngân. Đánh thật nhẹ.' }] },
  ] },
];
export const LESSONS = CHAPTERS.flatMap((c, ci) => c.lessons.map((l, li) => ({ ...l, no: `${ci + 1}.${li + 1}`, chapter: c.title })));
export const lesson = id => LESSONS.find(l => l.id === id);
