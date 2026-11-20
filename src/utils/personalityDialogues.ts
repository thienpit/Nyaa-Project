import { AffectionData, LEVEL_THRESHOLDS } from "../types/affection";

export function getRandomTimeGreeting(callSign = "bạn"): string {
  const hour = new Date().getHours();

  if (hour >= 5 && hour < 11) {
    const list = [
      `Chào buổi sáng ${callSign}! Đã ăn sáng uống cà phê chưa nè nyan~?`,
      `Mặt trời lên rồi kìa ${callSign} ơi, chúc bạn một ngày mới tràn đầy năng lượng meo! ✨`,
      `Ngáp một cái lấy tinh thần nào nyan~! Hôm nay chúng mình cùng cố gắng nhé ${callSign}!`,
      `Chào ngày mới ${callSign}! Nyaa vừa chải lông sạch sẽ để ngồi ngắm bạn làm việc nè~`,
    ];
    return list[Math.floor(Math.random() * list.length)];
  }

  if (hour >= 11 && hour < 14) {
    const list = [
      `Tới giờ cơm trưa rồi đó ${callSign}! Nhớ đi ăn kẻo đau bao tử nha nyan~`,
      `Nghỉ tay ăn trưa xíu đi bạn ơi! Bạn ăn gì cho Nyaa xin một miếng cá với meo~ 🐟`,
      `Làm việc cả buổi rồi, ăn no xong nhớ chợp mắt 15 phút cho tỉnh táo nhen ${callSign}!`,
    ];
    return list[Math.floor(Math.random() * list.length)];
  }

  if (hour >= 14 && hour < 18) {
    const list = [
      `Buổi chiều năng suất nha ${callSign}! Uống một ngụm nước lọc cho đỡ khô họng nè~`,
      `Vươn vai lắc cái hông xíu đi bạn ơi, ngồi lâu mỏi lưng dữ lắm á nyan~`,
      `Sắp hết giờ làm rồi kìa ${callSign}, cố lên xíu nữa là được về nghỉ ngơi rồi meo!`,
      `Có mệt quá thì bấm vào nựng Nyaa một cái cho nạp lại vitamin cute nha nyan~ 💖`,
    ];
    return list[Math.floor(Math.random() * list.length)];
  }

  if (hour >= 18 && hour < 22) {
    const list = [
      `Tối rồi nè ${callSign}! Cả ngày vất vả rồi, tối nay nhớ dành thời gian thư giãn nha meo~`,
      `Ăn tối ngon miệng chưa nè ${callSign}? Nyaa đang ngồi canh bạn lướt web nè nyan~`,
      `Buổi tối ấm áp nha bạn yêu! Có cần Nyaa bật bài nhạc nào chill chill không nè?`,
    ];
    return list[Math.floor(Math.random() * list.length)];
  }

  // Đêm khuya: 22h - 5h
  const list = [
    `Cú đêm phát hiện! Khuya lắc khuya lơ rồi ${callSign} ơi, mau đi ngủ sớm đi kẻo thâm mắt đó nyan! 🌙`,
    `Sao giờ này còn chưa ngủ nữa nè ${callSign}? Nyaa buồn ngủ díp cả hai mắt rồi nè meo~ zzz`,
    `Làm nốt rồi đi ngủ sớm nha bạn ơi, sức khỏe là quan trọng nhất trần đời đó nyan~`,
    `Khuya rồi mà máy tính vẫn sáng trưng thế này! Mau tắt máy lên giường đi ngủ ngoan đi mà meo~`,
  ];
  return list[Math.floor(Math.random() * list.length)];
}

export function getRandomPetDialogue(level: number, callSign = "bạn"): string {
  if (level <= 1) {
    const list = [
      `Hừm... ai cho ${callSign} nựng đó! Mà... gãi đúng chỗ ngứa dưới cằm rồi, meo meo~`,
      `Nhìn mặt ${callSign} gian gian nha, tính dụ Nyaa bằng cách gãi tai hả nyan?`,
      `Meo! Chạm nhẹ thôi nha, lông Nyaa mới chải óng ả lắm đó!`,
      `Ủa tự nhiên nựng người ta... mà công nhận tay ${callSign} ấm ghê meo~`,
    ];
    return list[Math.floor(Math.random() * list.length)];
  }

  if (level === 2) {
    const list = [
      `Meo meo~ Thích quá đi à! Nựng thêm xíu nữa bên tai trái đi ${callSign} ơi~`,
      `Bạn mát tay ghê á nyan! Cảm giác như đang được đi spa dành cho mèo vậy á~`,
      `${callSign} làm việc mệt không? Nyaa cho bạn sờ đệm măng cụt hồng nè meo! 🐾`,
      `Ngoan ngoan~ Được ${callSign} nựng là Nyaa vui cả ngày luôn á nyan!`,
    ];
    return list[Math.floor(Math.random() * list.length)];
  }

  if (level === 3) {
    const list = [
      `Sen của Nyaa là số một quả đất luôn á nyan! Cưng xỉu luôn á meo~ 💖`,
      `Meo meo~ Đã nựng là phải thương Nyaa mãi mãi đó nha ${callSign}!`,
      `Nyaa tan chảy thành một vũng nước luôn rồi nè ${callSign} ơi, đừng dừng lại mà nyan~`,
      `Mỗi lần ${callSign} xoa đầu là bao nhiêu mệt mỏi của Nyaa bay biến hết trơn!`,
    ];
    return list[Math.floor(Math.random() * list.length)];
  }

  // Level 4 & 5
  const list = [
    `Yêu ${callSign} nhất trần đời luôn á nyan! Dù cả vũ trụ có quay lưng thì Nyaa vẫn ở đây với bạn! 💖✨`,
    `Tụi mình là tri kỷ của nhau rồi đúng hông ${callSign}? Nyaa sẽ bảo vệ bạn khỏi deadline nha meo! 🛡️`,
    `Ước gì được biến thành mèo thật nhảy vào lòng ${callSign} nằm ngủ khò khò cả ngày luôn nyan~`,
    `Sen đỉnh chóp của Nyaa ơi, hôm nay bạn xứng đáng được nhận 1000 cái ôm từ Nyaa nè! 🐾💖`,
  ];
  return list[Math.floor(Math.random() * list.length)];
}

export function getClickThroughDialogue(enabled: boolean): string {
  if (enabled) {
    return "Nyaa hóa bóng ma tàng hình rồi nè! Bạn có thể click chuột xuyên qua người mình thoải mái nha~ (Bấm Alt+X để sờ được lại Nyaa nhé!) 👻";
  }
  return "Nyaa đã hiện hình trở lại rồi nè! Mau đưa tay ra nựng Nyaa tiếp đi bạn ơi nyan~ ✨";
}

export function addAffectionExp(
  current: AffectionData,
  expGained: number,
  type: "pet" | "chat" | "time"
): { updated: AffectionData; leveledUp: boolean; levelTitle?: string } {
  let newExp = current.exp + expGained;
  let newLevel = current.level;
  let petCount = current.petCount + (type === "pet" ? 1 : 0);
  let chatCount = current.chatCount + (type === "chat" ? 1 : 0);
  let minutesTogether = current.minutesTogether + (type === "time" ? 1 : 0);

  let currentThreshold = LEVEL_THRESHOLDS.find((t) => t.level === newLevel) || LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1];
  let leveledUp = false;

  while (newExp >= currentThreshold.maxExp && newLevel < LEVEL_THRESHOLDS.length) {
    newExp -= currentThreshold.maxExp;
    newLevel += 1;
    leveledUp = true;
    currentThreshold = LEVEL_THRESHOLDS.find((t) => t.level === newLevel) || LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1];
  }

  const updated: AffectionData = {
    level: newLevel,
    exp: newExp,
    maxExp: currentThreshold.maxExp,
    title: currentThreshold.title,
    petCount,
    chatCount,
    minutesTogether,
  };

  return { updated, leveledUp, levelTitle: updated.title };
}
