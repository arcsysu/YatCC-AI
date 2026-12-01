/* 广府早茶工作台的教学配置。项目键与 data-track 对应，色板键与 data-palette 对应。
 * 调整委托、默认文案、报价或打样颜色时，编辑这里。 */
const lingnanTeaStudioData = {
  projects: {
    order: {
      label: "游客点单卡",
      title: "帮第一次喝早茶的人点单",
      brief:
        "委托方设定为校园市集的广府文化摊位。游客不熟悉点心名称，摊位希望他们能凭图卡点出喜欢的两款点心。",
      deliverable: "3 张点心卡、一只纸套、单套成本表。",
      test: "让 3 位不熟悉广府早茶的人分别在 30 秒内点对两款，记下误认和停顿。",
      caption: "看图挑两款，指给店员看",
      proof: "点单卡 · 首张正面与色票",
      priceContext: "按每套 3 张卡和纸套估算。固定投入含首轮打样，单位成本含纸张、印刷和装配。",
      fixed: 60,
      cost: 4,
      price: 12,
      unit: "套",
      audience: "第一次体验广府早茶的游客",
      limit: "三张卡和一只纸套，使用常见纸张与两到三种主色",
    },
    play: {
      label: "亲子配对游戏",
      title: "让图卡变成一节美育小活动",
      brief:
        "委托方设定为社区美育活动点。带领者需要一份能在 15 分钟内完成的形色配对活动，家长看一页说明就能参与。",
      deliverable: "3 对配对图卡、1 页带领脚本、材料清单。",
      test: "先请 3 位成人代理体验者按说明带一轮，记录需要追问几次、哪张卡最容易配错。",
      caption: "找一找，哪种点心外形最像圆？",
      proof: "配对游戏 · 活动卡与图形卡",
      priceContext:
        "按每套亲子活动材料估算。固定投入含活动设计与打样，单位成本含印制、耗材和分摊的带领工时。",
      fixed: 90,
      cost: 7,
      price: 18,
      unit: "套",
      audience: "社区活动点的亲子家庭和带领者",
      limit: "十五分钟的桌面活动，三对大尺寸纸卡和一页带领脚本",
    },
    film: {
      label: "小店短片分镜",
      title: "让观众看完就知道如何点单",
      brief:
        "委托方设定为校园市集的一家早茶小店。片长只有 15 秒，学生需要用手机实拍讲清一款点心、一个卖点和一个下一步动作。",
      deliverable: "3 镜分镜、15 秒手机样片、制作服务报价。",
      test: "请 3 位目标观众只看一遍，分别说出主打点心和下一步动作，记录字幕看不清或信息断点。",
      caption: "到摊位，按图点一份虾饺",
      proof: "15 秒短片 · 三镜分镜草样",
      priceContext:
        "按每条短片服务估算。固定投入含前期策划，单位成本含每条短片拍摄、剪辑和交付工时。",
      fixed: 120,
      cost: 45,
      price: 90,
      unit: "单",
      audience: "早茶摊位的短视频观众和小店经营者",
      limit: "十五秒、三个镜头、手机实拍，结尾给出一个清楚的行动提示",
    },
  },
  palettes: {
    red: {
      label: "朱砂",
      ink: "#ad3928",
      dark: "#244b40",
      accent: "#edb754",
      stock: "#fcf2d6",
      ground: "#ebcc8e",
    },
    jade: {
      label: "青瓷",
      ink: "#216958",
      dark: "#183e40",
      accent: "#d5a84a",
      stock: "#eff1dc",
      ground: "#bdd3ba",
    },
    blue: {
      label: "靛蓝",
      ink: "#354889",
      dark: "#212e56",
      accent: "#e89a60",
      stock: "#f4eddd",
      ground: "#c5c6d6",
    },
  },
};
