window.MRC_SITE = (() => {
  const artistName = "medium rare code / 半熟代码";
  const platformSearchName = "medium rare code";
  const spotifyArtist = "https://open.spotify.com/artist/2yPc2lAxvMXOk5NdcpaM5M";
  const appleArtist = "https://music.apple.com/us/artist/medium-rare-code/1866278790";
  const youtubeArtist = "https://music.youtube.com/search?q=Medium%20Rare%20Code";
  const neteaseArtist = "https://music.163.com/#/artist?id=122312763";
  const qqMusicArtist = "https://y.qq.com/n/ryqq/singer/003q8VYf3K7ENw";

  function searchUrl(base, title) {
    return base + encodeURIComponent(platformSearchName + " " + title);
  }

  function neteaseSong(id) {
    return "https://music.163.com/#/song?id=" + id;
  }

  function neteaseAlbum(id) {
    return "https://music.163.com/#/album?id=" + id;
  }

  function qqSong(mid) {
    return "https://y.qq.com/n/ryqq/songDetail/" + mid;
  }

  function qqAlbum(mid) {
    return "https://y.qq.com/n/ryqq/albumDetail/" + mid;
  }

  function trackCountLabel(count) {
    return count === 1 ? "1 首" : count + " 首";
  }

  const chapters = [
    {
      id: "all",
      num: "00",
      title: "全部作品档案",
      titleEn: "Complete Archive",
      subtitle: "31 张发行 · 56 首原创录音",
      coord: "47.6062° N, 122.3321° W // FULL CATALOG",
      quote: "Raw input, warm output.",
      essay:
        "外表是理性的代码与太平洋西北岸的灰雨，切开却是五分熟的滚烫脉搏。从零下粉雪的极速俯冲，到凌晨两点三十七分的猫步；从瓦雄岛惨遭罚款的赶海重金属史诗，到跨越三千英里依然恒定的老友与爱人——这里收录了半熟代码全部未编译的生活切片。"
    },
    {
      id: "slope",
      num: "01",
      title: "雪线与越界",
      titleEn: "Cold Smoke & White Utopia",
      subtitle: "粉雪、山野与反叛的失重滑翔",
      coord: "ALTITUDE 2,400M // TEMP -12°C // BPM 128",
      quote: "They sell the mountain, but they can't sell the soul.",
      essay:
        "在半熟代码的宇宙里，滑雪从来不只是一项运动，而是一场浪漫的逃亡与自由宣言。无论是在干燥十一月的客厅地毯上假装过弯，还是把 KPI 留在没雪的橱窗里请病假冲向二十厘米粉雪，抑或钻过被资本圈禁的雪场绳索——零下粉雪扬成冷烟，胸腔脉搏却随节拍发烫。"
    },
    {
      id: "paws",
      num: "02",
      title: "毛茸茸的昼夜",
      titleEn: "Paws, Fur & 2:37 AM",
      subtitle: "猫狗缪斯与屋檐下的秘密尺度",
      coord: "02:37 AM // LIVING ROOM CANYON // 6 TAILS",
      quote: "名字喊到第三遍，一只耳朵却朝你的方向轻轻转了转。",
      essay:
        "当屋里最后一盏灯熄灭，十米木地板便长出峡谷的尺度。Dumpling、BunBun、Mango、Lucky、Oreo、Olly、Mochi……它们不是生活的点缀，而是共同居住的诗人与古神：是一场三秒钟的客厅甩水暴雨，是桌角少了一块的饼干，是平安夜壁炉旁最均匀的呼吸声。"
    },
    {
      id: "rain",
      num: "03",
      title: "雨城与荒诞日常",
      titleEn: "PNW Rain, Tides & Daily Epics",
      subtitle: "西雅图灰调、赶海血泪与生活幽默",
      coord: "PUGET SOUND // VASHON ISLAND // STAIRWELL",
      quote: "雨后的清香，胜过一切虚假的晴朗。",
      essay:
        "拒绝千篇一律的“加州阳光”，在西雅图如旧棉被般的雨水与灰调里重建内心的秩序。这里有走廊尽头借来的十分钟薄荷微风，有等绿卡下午忍不住的下拉刷新，有扫地机器人战胜衣架的黑色幽默，也有瓦雄岛为了挖象拔蚌惨遭170刀罚款、连水桶都被大海吞噬的交响力量金属镇魂曲。"
    },
    {
      id: "kin",
      num: "04",
      title: "时区变量与老友常数",
      titleEn: "Variables & Constants",
      subtitle: "漫长岁月、跨洋归途与挚友战歌",
      coord: "WEST COAST <-> EAST COAST // CONSTANTS",
      quote: "这世界辽阔得刚刚好，最美的从来不是终点，而是同行的脚步。",
      essay:
        "当时间与经纬度像程序变量一样不断流转，总有一些人是永不改变的常数：是把苦日子变出花样的田螺姑娘，是永远在半步之外守护的身影，是姥姥姥爷飞越太平洋降落西雅图时染红笑脸的枫叶，也是从西海岸到东海岸并肩作战三千英里的独作挚友。"
    }
  ];

  const chapterMap = {
    "small-gift-manual-virtue-city": "rain",
    "cold-smoke-warm-blood": "slope",
    "20cm": "slope",
    "ready-to-drop": "slope",
    "snow-check-not-today": "slope",
    "powder-flu": "slope",
    "side-by-side": "slope",
    "duck-the-rope": "slope",

    "2-37-am": "paws",
    "the-360-shake": "paws",
    "save-me-a-bite": "paws",
    "i-heard-you": "paws",
    "kitten-rain": "paws",
    "mango-akita-in-the-party": "paws",
    "the-perfect-crime": "paws",
    "six-tails-of-christmas": "paws",
    "shadow-of-the-snout": "paws",
    "mango-in-the-party": "paws",

    "pull-to-refresh": "rain",
    "breathing-room": "rain",
    "plum-rain": "rain",
    "legend-of-vashon": "rain",
    "collapse": "rain",
    "razor-sharp": "rain",
    "rain-of-two-cities": "rain",

    "half-a-step-behind": "kin",
    "long-years-with-you": "kin",
    "return-and-distance": "kin",
    "solo-author": "kin",
    "no-red-rocks-in-miami": "kin",
    "tian-luo-girl": "kin"
  };

  function release(data) {
    const links = data.links || [
      {
        label: "Apple Music",
        url: data.appleUrl || searchUrl("https://music.apple.com/us/search?term=", data.title),
        primary: true
      },
      {
        label: "YouTube Music",
        url: searchUrl("https://music.youtube.com/search?q=", data.title)
      },
      {
        label: "Spotify",
        url: data.spotifyUrl || searchUrl("https://open.spotify.com/search/", data.title)
      },
      {
        label: "QQ 音乐",
        url: data.qqUrl || searchUrl("https://y.qq.com/n/ryqq/search?w=", data.title) + "&t=song"
      },
      {
        label: "网易云",
        url: data.neteaseUrl || searchUrl("https://music.163.com/#/search/m/?s=", data.title)
      }
    ];

    return {
      ...data,
      chapter: data.chapter || chapterMap[data.slug] || "rain",
      tags: [data.genre, trackCountLabel(data.trackCount), data.released.slice(0, 4)],
      links
    };
  }

  return {
    artistName,
    platformSearchName,
    baseUrl: "https://mediumrarecode.com/",
    banner: "assets/medium-rare-code-background-2026.jpg",
    chapters,
    artistLinks: [
      {
        label: "Apple Music",
        url: appleArtist
      },
      {
        label: "YouTube Music",
        url: youtubeArtist
      },
      {
        label: "Spotify",
        url: spotifyArtist
      },
      {
        label: "QQ 音乐",
        url: qqMusicArtist
      },
      {
        label: "网易云",
        url: neteaseArtist
      }
    ],
    tracks: [
      release({
        slug: "small-gift-manual-virtue-city",
        title: "Small Gift Manual: Virtue City (Original Game Soundtrack)",
        releaseType: "EP",
        released: "2026-12-07",
        length: "11:37",
        genre: "Hip-Hop/Rap",
        trackCount: 4,
        cover: "assets/covers/small-gift-manual-virtue-city.jpg",
        appleUrl: "https://music.apple.com/us/album/small-gift-manual-virtue-city-original-game-soundtrack-ep/6843977115",
        spotifyUrl: "https://open.spotify.com/album/0hNT1plicd5CxKuJ048IAN",
        trackNames: ["Daylight Kingpin", "Black Tint, High Noon", "Asphalt Crown", "Pay for It Tomorrow"],
        trackLanguages: ["zxx", "zxx", "zxx", "en"],
        appleSongUrls: [
          "https://music.apple.com/us/album/daylight-kingpin/6843977115?i=6843977116",
          "https://music.apple.com/us/album/black-tint-high-noon/6843977115?i=6843977117",
          "https://music.apple.com/us/album/asphalt-crown/6843977115?i=6843977118",
          "https://music.apple.com/us/album/pay-for-it-tomorrow/6843977115?i=6843977119"
        ],
        spotifySongUrls: [
          "https://open.spotify.com/track/71R015Im86C2zpyJzKqIYe",
          "https://open.spotify.com/track/6ZlxyhuuFfMd2Cnha1hz58",
          "https://open.spotify.com/track/7HTBtl0YEJDxBaF5hYr2vq",
          "https://open.spotify.com/track/6oIq1Hmhpp5wMYW7JKXAe7"
        ],
        description:
          "隔着深色车窗，正午的阳光也暗了几分。等到霓虹灯映上湿漉漉的柏油路，远处的雪山还留着最后一点日光。\n\n《Small Gift Manual: Virtue City》的四首游戏原声，从《Daylight Kingpin》的合成器和低音出发，一路开到《Pay for It Tomorrow》。电吉他响起来，人声也跟着冲进了副歌。"
      }),
      release({
        slug: "cold-smoke-warm-blood",
        title: "Cold Smoke, Warm Blood",
        releaseType: "Album",
        released: "2026-11-02",
        length: "36:19",
        genre: "Rock",
        trackCount: 10,
        cover: "assets/covers/cold-smoke-warm-blood.jpg",
        appleUrl: "https://music.apple.com/us/album/cold-smoke-warm-blood/6831310457",
        qqUrl: qqAlbum("000Tcc9i46TDqG"),
        qqSongUrls: [
          qqSong("001k6NRr0UWTeW"),
          qqSong("004byPEk1b3fNs"),
          qqSong("000YNfdE3b5ezA"),
          qqSong("003eoQMs3YQWcG"),
          qqSong("003ti9vK1HSZ02"),
          qqSong("004QvJrv057r0q"),
          qqSong("000RORSd0D8Q8J"),
          qqSong("000wlUBz2poQgB"),
          qqSong("003lqGi34W7lZn"),
          qqSong("002vwNO21omFQD")
        ],
        trackLanguages: ["zh-Hans", "en", "en", "zxx", "en", "zxx", "zxx", "en", "zh-Hans", "zh-Hans"],
        trackNames: [
          "Sun on the Slope",
          "Glide Out",
          "Ghost in the Cloud",
          "Slalom Cadence",
          "Just White",
          "Whiteout Crescendo",
          "星尘漫滑",
          "Face Shot",
          "Sunset Cruise",
          "One Light Ahead"
        ],
        trackNamesZh: ["晴天雪道", "", "", "", "", "", "", "", "落日巡航", "夜雪追光"],
        songSlugs: [
          "sun-on-the-slope",
          "glide-out",
          "ghost-in-the-cloud",
          "slalom-cadence",
          "just-white",
          "whiteout-crescendo",
          "xing-chen-man-hua",
          "face-shot",
          "sunset-cruise",
          "one-light-ahead"
        ],
        songLinks: {
          6: [{ label: "QQ 音乐", url: qqSong("000RORSd0D8Q8J") }]
        },
        trackDescriptions: [
          "", "", "", "", "", "",
          "《星尘漫滑》收录于 QQ 音乐独立发行版《Cold Smoke, Warm Blood》，在 QQ 音乐收听。",
          "", "", ""
        ],
        description:
          "零下粉雪扬成冷烟，胸腔脉搏却随节拍发烫。在遮天雪浪的极速俯冲与寒夜追光的失重滑翔之间，听见群山与心跳的轰鸣。\n\nSee U on the Slope!"
      }),
      release({
        slug: "pull-to-refresh",
        title: "Pull to Refresh",
        titleZh: "下拉刷新",
        releaseType: "Single",
        released: "2026-10-22",
        length: "2:27",
        genre: "Hip-Hop/Rap",
        trackCount: 1,
        cover: "assets/covers/pull-to-refresh.jpg",
        appleUrl: "https://music.apple.com/us/album/pull-to-refresh-single/6825640316",
        qqUrl: qqSong("002dSv3D1mYmzp"),
        trackLanguages: ["zh-Hans"],
        trackNames: ["Pull to Refresh"],
        trackNamesZh: ["下拉刷新"],
        description:
          "一杯水，一扇百叶窗，一次忍不住的下拉刷新。漫长的事，总盼着在一个普通下午忽然有了答案。这首歌把紧绷、倔强和一点不服输的幽默，唱成送给等绿卡朋友的祝福。愿信箱很快有动静，愿屏幕终于报喜，也愿你踏实睡上一觉，醒来就能安排下一段生活。"
      }),
      release({
        slug: "breathing-room",
        title: "Breathing Room",
        titleZh: "借十分钟",
        releaseType: "Single",
        released: "2026-10-02",
        length: "3:37",
        genre: "Electronic",
        trackCount: 1,
        cover: "assets/covers/breathing-room.jpg",
        appleUrl: "https://music.apple.com/us/album/breathing-room-single/6818634450",
        qqUrl: qqSong("001NavL03yzJGi"),
        trackLanguages: ["zh-Hans"],
        trackNames: ["Breathing Room"],
        trackNamesZh: ["借十分钟"],
        description:
          "推开走廊尽头的门，忙碌的声音被留在身后。午后的光斜落在台阶上，穿堂风带着凉意，薄荷在舌尖慢慢化开。那些等着回复的消息、尚未做完的事情，暂时退到远处。城市仍在运转，这十分钟却可以只属于自己。坐一会儿，让呼吸找到自己的节奏，再推开门，轻快地回到日常。"
      }),
      release({
        slug: "20cm",
        title: "20cm",
        titleZh: "二十厘米",
        releaseType: "Single",
        released: "2026-09-29",
        length: "4:16",
        genre: "Pop",
        trackCount: 1,
        cover: "assets/covers/20cm.jpg",
        appleUrl: "https://music.apple.com/us/album/20cm-single/6817268839",
        qqUrl: qqSong("000mDYWl27a78O"),
        trackLanguages: ["zh-Hans"],
        trackNames: ["20cm"],
        trackNamesZh: ["二十厘米"],
        description:
          "雪下了一整夜，新雪终于漫过二十厘米。旧的滑痕被填平，松林间铺满厚厚的、还没人碰过的粉雪。闹钟没响，雪友群已经醒了；咖啡还烫着，心早就到了山上。把最宽的那块板锁上车顶，迎着天亮前的风雪出发。等第一道弧线划过空白的山坡，攒了一夜的期待，也终于扬成满身的雪。首班缆车底下见。"
      }),
      release({
        slug: "2-37-am",
        title: "2:37 AM",
        titleZh: "两点三十七",
        releaseType: "Single",
        released: "2026-09-27",
        length: "2:52",
        genre: "Dance",
        trackCount: 1,
        cover: "assets/covers/2-37-am.jpg",
        appleUrl: "https://music.apple.com/us/album/2-37-am-single/6816979655",
        qqUrl: qqSong("001IBqkO3MIokw"),
        trackLanguages: ["zh-Hans"],
        trackNames: ["2:37 AM"],
        trackNamesZh: ["两点三十七"],
        description:
          "两点三十七，屋里最后一盏灯已经熄了。走廊忽然长出另一种尺度：沙发后面有峡谷，门缝里有风，十米木地板足够完成一次秘密行动。一个影子贴着墙角消失，又在你梦境的边缘急转弯。天亮以前，这里暂时由它接管。"
      }),
      release({
        slug: "half-a-step-behind",
        title: "Half a Step Behind",
        titleZh: "半步之外",
        releaseType: "Single",
        released: "2026-09-27",
        length: "9:59",
        genre: "Alternative",
        trackCount: 2,
        cover: "assets/covers/half-a-step-behind.jpg",
        appleUrl: "https://music.apple.com/us/album/half-a-step-behind-single/6816775402",
        qqUrl: qqAlbum("003tyYXF0MMWr1"),
        qqSongUrls: [
          qqSong("00337coq2NddNp"),
          qqSong("000NDKWS2a35W7")
        ],
        trackLanguages: ["en", "zh-Hans"],
        trackNames: ["Half a Step Behind", "Half a Step Behind (Chinese Ver.)"],
        trackNamesZh: ["半步之外", "半步之外"],
        description: "我就在你身后，半步之外。"
      }),
      release({
        slug: "the-360-shake",
        title: "The 360 Shake",
        titleZh: "甩水离心机",
        releaseType: "Single",
        released: "2026-09-27",
        length: "2:30",
        genre: "Rock",
        trackCount: 1,
        cover: "assets/covers/the-360-shake.jpg",
        appleUrl: "https://music.apple.com/us/album/the-360-shake-single/6816745277",
        qqUrl: qqSong("002YUqF24Yxzmj"),
        trackLanguages: ["zh-Hans"],
        trackNames: ["The 360 Shake"],
        trackNamesZh: ["甩水离心机"],
        description:
          "门关上了，雨却没有留在外面。四只爪子在地板上站稳，黑白棕的毛忽然甩成一团，几百颗小水珠各自找到了去处。毛巾还悬在半空，客厅已经下完一场短促的雨。它抖抖蓬松的尾巴，带着刚刚放晴的神情，凑过来挨着你。"
      }),
      release({
        slug: "save-me-a-bite",
        title: "Save Me a Bite",
        titleZh: "吃不完的点心",
        releaseType: "Single",
        released: "2026-09-27",
        length: "3:27",
        genre: "Hip-Hop/Rap",
        trackCount: 1,
        cover: "assets/covers/save-me-a-bite.jpg",
        appleUrl: "https://music.apple.com/us/album/save-me-a-bite-single/6816620191",
        qqUrl: qqSong("004KBxJV1wfs90"),
        trackLanguages: ["zh-Hans"],
        trackNames: ["Save Me a Bite"],
        trackNamesZh: ["吃不完的点心"],
        description:
          "包装袋轻轻响了一下，远处的耳朵先转了过来。脚步停在拖鞋旁边，视线绕过天花板，最后还是落在你手里那半块点心上。谁也没有把心思说破。饼干少了一角，脚背多了一点温热，漫长的下午便有了两个人分着过的理由。"
      }),
      release({
        slug: "i-heard-you",
        title: "I Heard You",
        titleZh: "动了，但只动了耳朵",
        releaseType: "Single",
        released: "2026-09-27",
        length: "2:47",
        genre: "R&B/Soul",
        trackCount: 1,
        cover: "assets/covers/i-heard-you.jpg",
        appleUrl: "https://music.apple.com/us/album/i-heard-you-single/6816618421",
        qqUrl: qqSong("003flzT326rdTF"),
        trackLanguages: ["zh-Hans"],
        trackNames: ["I Heard You"],
        trackNamesZh: ["动了，但只动了耳朵"],
        description:
          "午后的光斜斜落进客厅。名字喊到第三遍，猫仍伏在那块温暖的地方，眼睛半合，尾巴纹丝不动。一只耳朵却朝你的方向轻轻转了转。你停下来，它也没再多做什么。阳光慢慢挪过地板，这场小小的对话，已经说完了。"
      }),
      release({
        slug: "ready-to-drop",
        title: "Ready to Drop",
        titleZh: "等不及冬天",
        releaseType: "Single",
        released: "2026-09-14",
        length: "3:32",
        genre: "Alternative",
        trackCount: 1,
        cover: "assets/covers/ready-to-drop.jpg",
        appleUrl: "https://music.apple.com/us/album/ready-to-drop-single/6812097485",
        qqUrl: qqSong("003DyjMP2lrwoP"),
        trackLanguages: ["zh-Hans"],
        trackNames: ["Ready to Drop"],
        trackNamesZh: ["等不及冬天"],
        description:
          "干燥的十一月客厅里，有人踩着单板在地毯上自得其乐地演练。窗外是一片没有雪意的晴朗天空，屋里的人正煞有介事地压低重心，找着过弯的平衡。微开的窗缝漏进一丝初冬的冷空气，脚下小小的地毯，仿佛悄悄延展成了起伏开阔的雪坡。天上一片雪花都还没有落下，但在身体前倾的瞬间，那场向往已久的滑行，早就已经在心里出发了。"
      }),
      release({
        slug: "plum-rain",
        title: "Plum Rain",
        titleZh: "梅雨季",
        releaseType: "Single",
        released: "2026-07-11",
        length: "3:23",
        genre: "Pop",
        trackCount: 1,
        cover: "assets/covers/plum-rain.jpg",
        appleUrl: "https://music.apple.com/us/album/plum-rain-single/6790198901",
        neteaseUrl: neteaseSong(3405497200),
        qqUrl: qqSong("0008nVrP0ROUoS"),
        trackLanguages: ["zh-Hans"],
        trackNames: ["Plum Rain"],
        trackNamesZh: ["梅雨季"],
        description: "献给所有在异乡乘风破浪，也贪恋家里那碗热汤的游子。"
      }),
      release({
        slug: "legend-of-vashon",
        title: "Legend of Vashon: Unearthing the Geoduck",
        titleZh: "瓦雄传说～地底巨神讨伐录～",
        releaseType: "Single",
        released: "2026-06-15",
        length: "7:05",
        genre: "Metal",
        trackCount: 2,
        cover: "assets/covers/legend-of-vashon.jpg",
        appleUrl: "https://music.apple.com/us/album/legend-of-vashon-unearthing-the-geoduck-single/6780435571",
        neteaseUrl: neteaseAlbum(381866605),
        qqUrl: qqAlbum("0018riNO1P5IT9"),
        qqSongUrls: [
          qqSong("003UW4TK0jOqGP"),
          qqSong("000phTZR3FjDYI")
        ],
        trackNames: ["Legend of Vashon", "Legend of Vashon"],
        trackNamesZh: ["ヴァション伝説 〜地底巨神討伐録〜", "瓦雄传说～地底巨神讨伐录～"],
        songSlugs: ["legend-of-vashon-jp", "legend-of-vashon-cn"],
        trackVersions: ["日语版", "中文版"],
        trackLanguages: ["ja", "zh-Hans"],
        trackDescriptions: [
          "日语版《ヴァション伝説 〜地底巨神討伐録〜》是本次发行的第一首录音，以交响力量金属讲述瓦雄岛的象拔蚌讨伐故事。四位赶海勇士遭遇罚款、丢失水桶的荒诞经历，被写成太平洋西北海岸的重金属传奇。同一发行另收录中文版，可通过下方曲目列表切换。",
          "中文版《瓦雄传说～地底巨神讨伐录～》是本次发行的第二首录音，讲述四位勇士在瓦雄岛寻找象拔蚌，遭遇170美元罚款、最终连水桶也被大海吞没的赶海经历。在 QQ 音乐打开这首 Metal 作品的中文版，或通过下方曲目列表收听同一发行中的日语版。"
        ],
        description: [
          "这是一部用交响力量金属谱写的赶海血泪史。记录了四位勇士在瓦雄岛为了捕获史诗级巨型象拔蚌，惨遭170刀罚款，并最终被大海无情吞噬了一个水桶的荒诞传奇。极致的重金属编曲与极度倒霉的现实碰撞，为你带来这首硬核的太平洋西北海岸镇魂曲。",
          "",
          "Legend of Vashon: Unearthing the Geoduck",
          "ヴァション伝説 〜地底巨神討伐録〜",
          "瓦雄传说～地底巨神讨伐录～"
        ].join("\n")
      }),
      release({
        slug: "collapse",
        title: "Collapse",
        titleZh: "摇摇欲坠",
        releaseType: "Single",
        released: "2026-06-05",
        length: "3:42",
        genre: "Alternative",
        trackCount: 1,
        cover: "assets/covers/collapse.jpg",
        appleUrl: "https://music.apple.com/us/album/collapse-single/6777000292",
        neteaseUrl: neteaseAlbum(379987900),
        qqUrl: qqSong("001tD4WR3yQhUS"),
        trackLanguages: ["zh-Hans"],
        trackNames: ["Collapse"],
        trackNamesZh: ["摇摇欲坠"],
        youtubeIds: ["vnA-FBOWHk8"],
        description: [
          "扫地机器人终于战胜了衣架",
          "Damn 这像极了我们摇摇欲坠的生活"
        ].join("\n")
      }),
      release({
        slug: "kitten-rain",
        title: "Kitten Rain",
        releaseType: "Single",
        released: "2026-04-20",
        length: "3:12",
        genre: "Jazz",
        trackCount: 1,
        cover: "assets/covers/kitten-rain.jpg",
        appleUrl: "https://music.apple.com/us/album/kitten-rain-single/1895340791",
        neteaseUrl: neteaseSong(3372706736),
        qqUrl: qqSong("001tliBO4Np8lb"),
        trackLanguages: ["zh-Hans"],
        trackNames: ["Kitten Rain"],
        trackNamesZh: ["衣服下小猫雨"],
        description: [
          "衣服下起小猫雨",
          "毛绒绒的钻进你的毛衣里",
          "没有闪电只有软软的踩踏",
          "一步一步踩碎大人的规矩"
        ].join("\n")
      }),
      release({
        slug: "razor-sharp",
        title: "Razor Sharp",
        titleZh: "爆桶",
        releaseType: "Single",
        released: "2026-04-20",
        length: "2:47",
        genre: "House",
        trackCount: 1,
        cover: "assets/covers/razor-sharp.jpg",
        appleUrl: "https://music.apple.com/us/album/razor-sharp-single/1895235415",
        neteaseUrl: neteaseSong(3372712803),
        qqUrl: qqSong("002V84Sj2rzlBj"),
        trackLanguages: ["en"],
        trackNames: ["Razor Sharp"],
        trackNamesZh: ["爆桶"],
        description: [
          "我们是 razor clam大 pro！ Oh yeah!",
          "爆桶！爆桶！绝无空军的 title！",
          "看准小沙眼铲子一挥管你躲多深通通带走",
          "七十！八十！数到手抽筋嘴角疯狂上疯狂上翘",
          "今天这片海滩上我们绝对是最嚣张的崽！"
        ].join("\n")
      }),
      release({
        slug: "snow-check-not-today",
        title: "Snow Check, Not Today",
        releaseType: "Single",
        released: "2026-04-19",
        length: "7:54",
        genre: "R&B/Soul",
        trackCount: 2,
        cover: "assets/covers/snow-check-not-today.jpg",
        appleUrl: "https://music.apple.com/us/album/snow-check-not-today-single/1894795227",
        neteaseUrl: neteaseAlbum(372077031),
        qqUrl: qqAlbum("001Dt4GF0NUmlL"),
        qqSongUrls: [
          qqSong("002eMkyB2oaT0G"),
          qqSong("000K9hwa1845tC")
        ],
        trackLanguages: ["zh-Hans", "zh-Hans"],
        trackNames: ["Snow Check", "Not Today"],
        trackNamesZh: ["不交卷的周末", "不交卷的周末"],
        description: [
          "我只想 抱着自由 不想提前交卷",
          "在这 快节奏的时代 留一点点空间",
          "没经过 他的允许 怎敢 让他出现？",
          "万一他 也不想 参与这 疲惫的冒险",
          "不去 轻易打扰 是我 给的成全",
          "我自己的 剧本 还要 慢慢地翻篇"
        ].join("\n")
      }),
      release({
        slug: "return-and-distance",
        title: "Return and Distance",
        titleZh: "归途与远方",
        releaseType: "Single",
        released: "2026-04-19",
        length: "2:57",
        genre: "Pop",
        trackCount: 1,
        cover: "assets/covers/return-and-distance.jpg",
        appleUrl: "https://music.apple.com/us/album/return-and-distance-single/1895111604",
        neteaseUrl: neteaseSong(3372711108),
        qqUrl: qqSong("001k8DlO1OxOI3"),
        trackLanguages: ["zh-Hans"],
        trackNames: ["Return and Distance"],
        trackNamesZh: ["归途与远方"],
        description: [
          "这一年 最值得纪念的瞬间",
          "是牵起姥姥姥爷 微微勾楼的肩",
          "飞越过大洋彼岸 降落在西雅图的天",
          "看加拿大的枫叶 染红了笑脸"
        ].join("\n")
      }),
      release({
        slug: "mango-akita-in-the-party",
        title: "Mango(Akita) in the Party",
        titleZh: "唯一的秋田",
        releaseType: "Single",
        released: "2026-04-07",
        length: "1:42",
        genre: "Pop",
        trackCount: 1,
        cover: "assets/covers/mango-akita-in-the-party.jpg",
        appleUrl: "https://music.apple.com/us/album/mango-akita-in-the-party-single/1892163851",
        neteaseUrl: neteaseSong(3367614357),
        qqUrl: qqSong("002xh3Mw3S7gxN"),
        trackLanguages: ["zh-Hans"],
        trackNames: ["Mango(Akita) in the Party"],
        trackNamesZh: ["唯一的秋田"],
        description: "真正的狠角色 往往话很少"
      }),
      release({
        slug: "powder-flu",
        title: "Powder Flu",
        titleZh: "请病假去滑雪才是一件很嘻哈的事情",
        releaseType: "Single",
        released: "2026-03-04",
        length: "8:54",
        genre: "Hip-Hop/Rap",
        trackCount: 3,
        cover: "assets/covers/powder-flu.jpg",
        appleUrl: "https://music.apple.com/us/album/powder-flu-single/1882546811",
        qqUrl: qqAlbum("001PJE7G1etopq"),
        qqSongUrls: [
          qqSong("001BIgAP20BgL0"),
          qqSong("003PxOwF1gKFKu"),
          qqSong("002R9AY32kqooX")
        ],
        trackLanguages: ["en", "en", "en"],
        trackNames: [
          "Powder Flu (Black Diamond Ver.)",
          "Powder Flu (Bluebird Day Ver.)",
          "White Escape"
        ],
        trackNamesZh: [
          "请病假去滑雪才是一件很嘻哈的事情",
          "请病假去滑雪才是一件很嘻哈的事情",
          "白色逃亡"
        ],
        neteaseUrl: neteaseAlbum(364676671),
        description: [
          "请个假去滑雪 是一场浪漫的逃亡",
          "不管什么kpi 把它留在没雪的橱窗",
          "换上我的雪板 冲向白色的乌托邦",
          "这才是属于我们 独家的疯狂"
        ].join("\n")
      }),
      release({
        slug: "side-by-side",
        title: "Side by Side",
        releaseType: "Single",
        released: "2026-02-18",
        length: "4:00",
        genre: "Alternative",
        trackCount: 1,
        cover: "assets/covers/side-by-side.jpg",
        appleUrl: "https://music.apple.com/us/album/side-by-side-single/1878888979",
        neteaseUrl: neteaseSong(3351153232),
        qqUrl: qqSong("003NJJwk0uOYaO"),
        trackLanguages: ["en"],
        trackNames: ["Side by Side"],
        trackNamesZh: ["双影同踪"]
      }),
      release({
        slug: "solo-author",
        title: "Solo Author",
        titleZh: "独作",
        releaseType: "Single",
        released: "2026-01-09",
        length: "2:29",
        genre: "Pop",
        trackCount: 1,
        cover: "assets/covers/solo-author.jpg",
        appleUrl: "https://music.apple.com/us/album/solo-author-single/1867725965",
        neteaseUrl: neteaseSong(3337581601),
        qqUrl: qqSong("0024TJ9u2Tifh9"),
        trackLanguages: ["en"],
        trackNames: ["Solo Author"],
        trackNamesZh: ["独作"],
        description:
          "一首献给挚友的“学术战歌”。从 West Coast 到 East Coast，跨越三千英里的距离，致敬 并肩成长的岁月。"
      }),
      release({
        slug: "no-red-rocks-in-miami",
        title: "No Red Rocks in Miami",
        titleZh: "迈阿密没有Red Rock",
        releaseType: "Single",
        released: "2026-01-08",
        length: "2:02",
        genre: "Pop",
        trackCount: 1,
        cover: "assets/covers/no-red-rocks-in-miami.jpg",
        appleUrl: "https://music.apple.com/us/album/no-red-rocks-in-miami-single/1867417702",
        neteaseUrl: neteaseSong(3337369817),
        qqUrl: qqSong("0031lWLx1sk6AT"),
        trackLanguages: ["en"],
        trackNames: ["No Red Rocks in Miami"],
        trackNamesZh: ["迈阿密没有Red Rock"],
        description:
          "当西雅图 Puget Sound 的海风撞上迈阿密南沙滩的暖阳，一场跨越经纬度的“塑料兄弟情”在音符中爆发。"
      }),
      release({
        slug: "the-perfect-crime",
        title: "The Perfect Crime",
        titleZh: "完美犯罪",
        releaseType: "Single",
        released: "2026-01-07",
        length: "2:58",
        genre: "Jazz",
        trackCount: 1,
        cover: "assets/covers/the-perfect-crime.jpg",
        appleUrl: "https://music.apple.com/us/album/the-perfect-crime-single/1867119819",
        qqUrl: qqSong("002aLuCI4VBKag"),
        trackLanguages: ["zh-Hans"],
        trackNames: ["The Perfect Crime"],
        trackNamesZh: ["完美犯罪"],
        description: "Dumpling & BunBun 最佳拍档"
      }),
      release({
        slug: "tian-luo-girl",
        title: "Tian-Luo Girl",
        titleZh: "田螺姑娘",
        releaseType: "Single",
        released: "2026-01-06",
        length: "3:02",
        genre: "Rock",
        trackCount: 1,
        cover: "assets/covers/tian-luo-girl.jpg",
        appleUrl: "https://music.apple.com/us/album/tian-luo-girl-single/1866813658",
        neteaseUrl: neteaseSong(3336377346),
        qqUrl: qqSong("001DBQxe4Yzkw7"),
        trackLanguages: ["en"],
        trackNames: ["Tian-Luo Girl"],
        trackNamesZh: ["田螺姑娘"],
        description: [
          "生活很难，但你总是那个把日子变出花样的魔术师。 丰富多彩才是真相。",
          "",
          "献给我的田螺姑娘。"
        ].join("\n")
      }),
      release({
        slug: "rain-of-two-cities",
        title: "Rain of Two Cities",
        titleZh: "雨的两座城",
        releaseType: "Single",
        released: "2026-01-06",
        length: "3:54",
        genre: "Folk",
        trackCount: 1,
        cover: "assets/covers/rain-of-two-cities.jpg",
        appleUrl: "https://music.apple.com/us/album/rain-of-two-cities-single/1866829217",
        neteaseUrl: neteaseSong(3336337046),
        qqUrl: qqSong("000sZqqx36O4nK"),
        trackLanguages: ["en"],
        trackNames: ["Rain of Two Cities"],
        trackNamesZh: ["雨的两座城"],
        description: [
          "从太平洋西北岸如旧棉被般的温柔，到旧街巷里那种狂野的泥土芬芳。这首歌拒绝了常人眼中“加州阳光”式的明媚，转而拥抱一种更真实、更有质感的灰色。",
          "",
          "当世界都在追逐晴朗，我们是否忽略了雨水带来的宁静？ 在喧嚣的白噪音中，有人听到了烦躁，而有人听到了归属。 这就不仅是一次对天气的记录，更是一次关于“内心秩序”的重建。 雨后的清香，胜过一切虚假的晴朗。"
        ].join("\n")
      }),
      release({
        slug: "six-tails-of-christmas",
        title: "Six Tails of Christmas",
        titleZh: "平安夜的尾巴",
        releaseType: "EP",
        released: "2026-01-06",
        length: "12:35",
        genre: "R&B/Soul",
        trackCount: 4,
        cover: "assets/covers/six-tails-of-christmas.jpg",
        appleUrl: "https://music.apple.com/us/album/six-tails-of-christmas-ep/1866840340",
        neteaseUrl: neteaseAlbum(357276508),
        qqUrl: qqAlbum("0045dcgQ4Lcwiy"),
        qqSongUrls: [
          qqSong("001I7SZZ1Z2FCp"),
          qqSong("003KSu8D2MCJ27"),
          qqSong("002qsUIw1qnn9N"),
          qqSong("003XYp3j0psQ3B")
        ],
        trackLanguages: ["zh-Hans", "zh-Hans", "zh-Hans", "zh-Hans"],
        trackNames: ["Wang Wang", "Paws & Pause", "Fireplace & Fur", "Furry and the Bright"],
        trackNamesZh: ["汪汪", "爪子与暂停键", "壁炉与毛茸茸", "暖绒与流光"],
        description: [
          "本张专辑收录了来自平安夜的真实采样：壁炉的燃烧声、酒杯的碰撞声，以及狗狗们均匀的呼吸声。没有复杂的编曲，只有最纯粹的 Chill 节奏。",
          "",
          "Olly / Mochi / Mango(x2) / Doge / Lucky —— 它们是今晚的主角，也是这几首歌的灵感缪斯。",
          "",
          "戴上耳机，Lay it back。 把烦恼留在门外，今晚我们只负责放松。"
        ].join("\n")
      }),
      release({
        slug: "shadow-of-the-snout",
        title: "Shadow of the Snout",
        titleZh: "长吻之影：审判降临",
        releaseType: "Single",
        released: "2026-01-06",
        length: "2:40",
        genre: "Comedy",
        trackCount: 1,
        cover: "assets/covers/shadow-of-the-snout.jpg",
        appleUrl: "https://music.apple.com/us/album/shadow-of-the-snout-single/1866819107",
        neteaseUrl: neteaseSong(3336319628),
        qqUrl: qqSong("003gAuv94QKw7K"),
        trackLanguages: ["zh-Hans"],
        trackNames: ["Shadow of the Snout"],
        trackNamesZh: ["长吻之影：审判降临"],
        description: [
          "谁说长脸狗狗不能拥有自己的 Boss Fight BGM？Lucky 和 Oreo 化身古神，带给你来自“车座子”的终极压迫感。颤抖吧螃蟹！",
          "",
          "#EpicMusic #Sheltie #Iggy #Funny #NewMusic"
        ].join("\n")
      }),
      release({
        slug: "mango-in-the-party",
        title: "Mango in the Party",
        releaseType: "Single",
        released: "2026-01-06",
        length: "2:00",
        genre: "Pop",
        trackCount: 1,
        cover: "assets/covers/mango-in-the-party.jpg",
        appleUrl: "https://music.apple.com/us/album/mango-in-the-party-single/1867061085",
        neteaseUrl: neteaseSong(3351177236),
        qqUrl: qqSong("000guSsQ4EmACd"),
        trackLanguages: ["en"],
        trackNames: ["Mango in the Party"]
      }),
      release({
        slug: "duck-the-rope",
        title: "Duck the Rope",
        titleZh: "越界",
        releaseType: "Single",
        released: "2026-01-05",
        length: "7:54",
        genre: "Hip-Hop/Rap",
        trackCount: 2,
        cover: "assets/covers/duck-the-rope.jpg",
        appleUrl: "https://music.apple.com/us/album/duck-the-rope-single/1866784156",
        qqUrl: qqAlbum("001x4DdK1t3A3l"),
        qqSongUrls: [
          qqSong("001IjMKb2oIsjt"),
          qqSong("003PiKAg0GtQ7E")
        ],
        trackLanguages: ["zh-Hans", "zh-Hans"],
        trackNames: ["Duck the Rope", "The Restricted Zone"],
        trackNamesZh: ["越界", "禁区"],
        description:
          "在这个雪季，滑雪这项运动正在经历前所未有的撕裂。一边是手握垄断权力的滑雪集团，通过超售季卡让雪场变得像早高峰的地铁，同时用最严苛的规则限制滑手的自由；另一边是像禾木这样的新兴圣地，资本借着“安全”的名义将公共山野圈为私有，明码标价——只有花钱，才能滑道外；只有付费，才能触碰粉雪。 They sell the mountain, but they can't sell the soul. 这里没有规则，只有雪，和不屈的灵魂。"
      }),
      release({
        slug: "long-years-with-you",
        title: "Long Years With You",
        titleZh: "陪你度过漫长岁月",
        releaseType: "EP",
        released: "2026-05-20",
        length: "17:27",
        genre: "Mandopop",
        trackCount: 5,
        cover: "assets/covers/long-years-with-you.jpg",
        neteaseUrl: neteaseAlbum(377477263),
        links: [
          {
            label: "网易云",
            url: neteaseAlbum(377477263)
          }
        ],
        trackLanguages: ["und", "und", "und", "und", "und"],
        trackNames: [
          "Standard Answer to Happiness",
          "The Longest Romance",
          "A World Wide Enough",
          "Two Backpacks on the Road",
          "Timezone Variables and Old Friend Constants"
        ],
        trackNamesZh: [
          "幸福标准答案",
          "最长情的浪漫",
          "世界辽阔刚刚好",
          "两只背包的旅途",
          "时区变量与老友常数"
        ],
        songSlugs: [
          "standard-answer-to-happiness",
          "the-longest-romance",
          "a-world-wide-enough",
          "two-backpacks-on-the-road",
          "timezone-variables-and-old-friend-constants"
        ],
        description: [
          "这世界辽阔的刚刚好 适合结伴去感触",
          "最美的从来不是终点 而是同行的脚步"
        ].join("\n")
      })
    // Keep the original catalog numbers when a release is filed out of date order.
    ].map((track, index, tracks) => ({
      ...track,
      catNo: "MRC-" + String(tracks.length - index).padStart(3, "0")
    })).sort((a, b) => b.released.localeCompare(a.released))
  };
})();
