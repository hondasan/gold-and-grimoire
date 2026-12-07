import {
  ArmorItem,
  AttackSpell,
  DefenseSpell,
  EquipmentOrSpell,
  FieldItem,
  FieldSpell,
  ItemRarity,
  WeaponItem,
} from '../types/game';

export const WEAPONS: WeaponItem[] = [
  {
    id: 'w_iron_blade',
    kind: 'WEAPON',
    name: 'どうのつるぎ',
    flavor: '冒険の最初に頼りになる扱いやすい剣。基本の攻撃力を高める。',
    price: 350,
    atBonus: 6,
    mgBonus: 1,
    spBonus: 0,
    tier: 1,
    effect: 'NONE',
  },
  {
    id: 'w_shadow_dagger',
    kind: 'WEAPON',
    name: 'シーフダガー',
    flavor: '軽く振り回せる短剣。素早さと会心の一撃が出やすくなる。',
    price: 420,
    atBonus: 5,
    mgBonus: 0,
    spBonus: 5,
    tier: 1,
    effect: 'CRIT_BOOST',
  },
  {
    id: 'w_ignis_wand',
    kind: 'WEAPON',
    name: 'ほのおのつえ',
    flavor: '炎の宝石がついた魔法の杖。魔力と魔法攻撃を強める。',
    price: 450,
    atBonus: 2,
    mgBonus: 8,
    spBonus: 1,
    tier: 1,
    effect: 'MAGIC_BLADE',
  },
  {
    id: 'w_silver_lance',
    kind: 'WEAPON',
    name: 'はがねのやり',
    flavor: 'まっすぐ突いて攻める丈夫な槍。安定したダメージを与えられる。',
    price: 500,
    atBonus: 8,
    mgBonus: 2,
    spBonus: 2,
    tier: 1,
    effect: 'NONE',
  },
  {
    id: 'w_dainsleif',
    kind: 'WEAPON',
    name: 'はがねのつるぎ',
    flavor: 'きたえられた鋼の剣。威力が大きく上がり会心も狙える。',
    price: 950,
    atBonus: 15,
    mgBonus: 4,
    spBonus: 2,
    tier: 2,
    effect: 'CRIT_BOOST',
  },
  {
    id: 'w_tempest_twin',
    kind: 'WEAPON',
    name: 'はやぶさのけん',
    flavor: '風のように素早く斬りつける名剣。素早さと会心率が大きく伸びる。',
    price: 1050,
    atBonus: 13,
    mgBonus: 2,
    spBonus: 9,
    tier: 2,
    effect: 'CRIT_BOOST',
  },
  {
    id: 'w_thanatos_scythe',
    kind: 'WEAPON',
    name: 'きせきのつるぎ',
    flavor: '敵に与えたダメージに応じて自分のHPが少し回復する不思議な剣。',
    price: 1150,
    atBonus: 14,
    mgBonus: 8,
    spBonus: 3,
    tier: 2,
    effect: 'LIFESTEAL',
  },
  {
    id: 'w_necronomicon',
    kind: 'WEAPON',
    name: 'まどうしのつえ',
    flavor: '魔力がこもった上級杖。呪文の威力を大幅に引き上げる。',
    price: 1100,
    atBonus: 4,
    mgBonus: 17,
    spBonus: 3,
    tier: 2,
    effect: 'MAGIC_BLADE',
  },
  {
    id: 'w_longinus',
    kind: 'WEAPON',
    name: 'ドラゴンキラー',
    flavor: '硬いよろいも貫いてダメージを通す、強敵対策にぴったりの武器。',
    price: 1250,
    atBonus: 16,
    mgBonus: 5,
    spBonus: 4,
    tier: 2,
    effect: 'PIERCE_DF',
  },
  {
    id: 'w_muramasa',
    kind: 'WEAPON',
    name: 'こおりのやいば',
    flavor: '冷気をまとった鋭い剣。高い攻撃力とHP回復効果を併せ持つ。',
    price: 1300,
    atBonus: 18,
    mgBonus: 3,
    spBonus: 6,
    tier: 2,
    effect: 'LIFESTEAL',
  },
  {
    id: 'w_balmung',
    kind: 'WEAPON',
    name: 'ほのおのつるぎ',
    flavor: '燃え上がる炎の力を宿した大剣。一撃の破壊力が非常に高い。',
    price: 2100,
    atBonus: 27,
    mgBonus: 6,
    spBonus: 2,
    tier: 3,
    effect: 'CRIT_BOOST',
  },
  {
    id: 'w_astral_blade',
    kind: 'WEAPON',
    name: 'ひかりのつるぎ',
    flavor: '聖なる光を放つ伝説の剣。魔王化した相手に対して特に強い。',
    price: 2300,
    atBonus: 24,
    mgBonus: 14,
    spBonus: 8,
    tier: 3,
    effect: 'DARK_LORD_SLAYER',
  },
  {
    id: 'w_void_cannon',
    kind: 'WEAPON',
    name: 'けんじゃのつえ',
    flavor: '大賢者が愛用した最高峰の杖。魔力攻撃の威力が極限まで上がる。',
    price: 2200,
    atBonus: 10,
    mgBonus: 28,
    spBonus: 7,
    tier: 3,
    effect: 'MAGIC_BLADE',
  },
  {
    id: 'w_gungnir',
    kind: 'WEAPON',
    name: 'いなずまのやり',
    flavor: '雷をまとった神聖な槍。相手の防御力を貫いて大ダメージを与える。',
    price: 2400,
    atBonus: 26,
    mgBonus: 10,
    spBonus: 10,
    tier: 3,
    effect: 'PIERCE_DF',
  },
  {
    id: 'w_apocalypse',
    kind: 'WEAPON',
    name: 'はやぶさの剣・改',
    flavor: '目にも止まらぬ連続斬りを放ち、攻撃しながらHPも回復できる逸品。',
    price: 2600,
    atBonus: 29,
    mgBonus: 10,
    spBonus: 12,
    tier: 3,
    effect: 'LIFESTEAL',
  },
  {
    id: 'w_eternity_rod',
    kind: 'WEAPON',
    name: '大賢者のつえ',
    flavor: '魔法攻撃を極めた究極の杖。魔王への特効効果も備える。',
    price: 2500,
    atBonus: 12,
    mgBonus: 32,
    spBonus: 9,
    tier: 3,
    effect: 'DARK_LORD_SLAYER',
  },
  {
    id: 'w_midas_sword',
    kind: 'WEAPON',
    name: 'ゴールドソード',
    flavor: '黄金の輝きを放つ剣。敵に与えたダメージに応じてゴールドを奪う。',
    price: 1180,
    atBonus: 13,
    mgBonus: 4,
    spBonus: 5,
    tier: 2,
    effect: 'GOLD_STEAL',
  },
  {
    id: 'w_roulette_edge',
    kind: 'WEAPON',
    name: 'カジノソード',
    flavor: '攻撃するたび威力が0.5倍〜2.4倍に変化する、運だめしの面白い剣。',
    price: 1220,
    atBonus: 15,
    mgBonus: 5,
    spBonus: 7,
    tier: 2,
    effect: 'GAMBLE_STRIKE',
  },
  {
    id: 'w_rebellion_blade',
    kind: 'WEAPON',
    name: 'ぎゃくてんの剣',
    flavor: 'ピンチになるほど本気が出る剣。HPが減るほど攻撃力が最大+60%上がる。',
    price: 1350,
    atBonus: 16,
    mgBonus: 6,
    spBonus: 5,
    tier: 2,
    effect: 'UNDERDOG_POWER',
  },
  {
    id: 'w_ragnarok_star',
    kind: 'WEAPON',
    name: '王者のつるぎ',
    flavor: '防御貫通・会心強化・HP回復のすべてを備えた最強の剣。',
    price: 2850,
    atBonus: 31,
    mgBonus: 16,
    spBonus: 12,
    tier: 3,
    effect: 'TRIPLE_BREAKER',
  },
  // 非売品レア武器 12種追加
  {
    id: 'w_swift_rapier',
    kind: 'WEAPON',
    name: 'しっぷうのレイピア',
    flavor: '風のように素早い細剣。先攻を取りやすく1ターン目の与ダメージが+25%上がる。',
    price: 1240,
    atBonus: 14,
    mgBonus: 3,
    spBonus: 11,
    tier: 2,
    effect: 'FIRST_STRIKE',
  },
  {
    id: 'w_scholar_blade',
    kind: 'WEAPON',
    name: 'しゅぎょうの剣',
    flavor: '持つ者の成長を促す不思議な剣。バトル勝利時の獲得EXPが1.5倍になる。',
    price: 1260,
    atBonus: 15,
    mgBonus: 8,
    spBonus: 5,
    tier: 2,
    effect: 'EXP_BOOST',
  },
  {
    id: 'w_twin_chakram',
    kind: 'WEAPON',
    name: 'そうじんのチャクラム',
    flavor: '手元に戻る双刃の輪。物理攻撃が命中したとき+35%の追撃が発生する。',
    price: 1320,
    atBonus: 14,
    mgBonus: 5,
    spBonus: 8,
    tier: 2,
    effect: 'DOUBLE_STRIKE',
  },
  {
    id: 'w_breaker_axe',
    kind: 'WEAPON',
    name: 'まじんのオノ',
    flavor: '重厚な破壊の斧。相手のカウンターをへし折って反撃ダメージを60%軽減する。',
    price: 1380,
    atBonus: 19,
    mgBonus: 0,
    spBonus: 2,
    tier: 2,
    effect: 'COUNTER_BREAKER',
  },
  {
    id: 'w_crimson_katana',
    kind: 'WEAPON',
    name: 'ようとうムラマサ',
    flavor: '鋭い妖気をまとう名刀。必殺とくぎの威力が+30%強化される。',
    price: 2180,
    atBonus: 28,
    mgBonus: 6,
    spBonus: 10,
    tier: 3,
    effect: 'SPECIAL_BOOST',
  },
  {
    id: 'w_golden_halberd',
    kind: 'WEAPON',
    name: '黄金のハルバード',
    flavor: '黄金に輝く豪奢な戦斧槍。所持金が多いほど与ダメージが最大+35%伸びる。',
    price: 2280,
    atBonus: 25,
    mgBonus: 8,
    spBonus: 7,
    tier: 3,
    effect: 'WEALTH_BLADE',
  },
  {
    id: 'w_storm_claws',
    kind: 'WEAPON',
    name: 'らいじんのツメ',
    flavor: '雷の如き連撃を叩き込む神速の爪。物理ヒット時に+35%の追撃が入る。',
    price: 2320,
    atBonus: 24,
    mgBonus: 7,
    spBonus: 15,
    tier: 3,
    effect: 'DOUBLE_STRIKE',
  },
  {
    id: 'w_metal_slayer_blade',
    kind: 'WEAPON',
    name: 'はぐれメタルの剣',
    flavor: '秘伝の鍛造で生まれた銀閃の剣。バトル勝利時の獲得EXPが1.5倍になる。',
    price: 2380,
    atBonus: 26,
    mgBonus: 10,
    spBonus: 14,
    tier: 3,
    effect: 'EXP_BOOST',
  },
  {
    id: 'w_chrono_scythe',
    kind: 'WEAPON',
    name: 'じくうの大鎌',
    flavor: '時を断ち先手を奪う究極の大鎌。先攻判定SP+25%＆初撃ダメージ+25%。',
    price: 2580,
    atBonus: 28,
    mgBonus: 20,
    spBonus: 14,
    tier: 3,
    effect: 'FIRST_STRIKE',
  },
  {
    id: 'w_titan_hammer',
    kind: 'WEAPON',
    name: 'ギガントハンマー',
    flavor: '大地をも砕く巨神の槌。必殺で相手のカウンターを粉砕し反撃を大幅軽減！',
    price: 2680,
    atBonus: 34,
    mgBonus: 4,
    spBonus: 4,
    tier: 3,
    effect: 'COUNTER_BREAKER',
  },
  {
    id: 'w_dragon_emperor_sword',
    kind: 'WEAPON',
    name: 'りゅうおうの魔剣',
    flavor: '竜王の闘気を封じた覇剣。必殺とくぎの威力が+30%跳ね上がる！',
    price: 2750,
    atBonus: 32,
    mgBonus: 18,
    spBonus: 10,
    tier: 3,
    effect: 'SPECIAL_BOOST',
  },
  {
    id: 'w_billionaire_scepter',
    kind: 'WEAPON',
    name: '億万長者の王笏',
    flavor: '財力そのものを力に変える至宝の王笏。所持金に応じ全攻撃が最大+35%強化！',
    price: 2900,
    atBonus: 26,
    mgBonus: 28,
    spBonus: 11,
    tier: 3,
    effect: 'WEALTH_BLADE',
  },
  // 非売品レア武器 16種追加（特殊・ボード・経済効果付き）
  {
    id: 'w_lucky_sabre',
    kind: 'WEAPON',
    name: 'ラッキーサーベル',
    flavor: '星運を宿した銀の細剣。25%の確率でダイスが+1個増える！',
    price: 1180,
    atBonus: 13,
    mgBonus: 4,
    spBonus: 9,
    tier: 2,
    effect: 'LUCKY_DICE',
  },
  {
    id: 'w_gale_dagger',
    kind: 'WEAPON',
    name: 'はやての短剣',
    flavor: '疾風を纏った短剣。30%の確率で移動歩数が+2歩伸びる！',
    price: 1160,
    atBonus: 12,
    mgBonus: 3,
    spBonus: 13,
    tier: 2,
    effect: 'WIND_STEP',
  },
  {
    id: 'w_merchant_cane',
    kind: 'WEAPON',
    name: '行商人の銀杖',
    flavor: '商談を優位に進める杖。空き店の購入価格が10%OFFになる！',
    price: 1150,
    atBonus: 11,
    mgBonus: 9,
    spBonus: 8,
    tier: 2,
    effect: 'SHOP_DISCOUNT',
  },
  {
    id: 'w_broker_rapier',
    kind: 'WEAPON',
    name: '証券王の細剣',
    flavor: '市場の流れを見極める細剣。株の購入価格が8%OFFになる！',
    price: 1220,
    atBonus: 13,
    mgBonus: 8,
    spBonus: 9,
    tier: 2,
    effect: 'STOCK_DISCOUNT',
  },
  {
    id: 'w_frost_brand',
    kind: 'WEAPON',
    name: 'ふぶきのつるぎ',
    flavor: '氷雪の魔力を宿した剣。物理攻撃+15%＆相手のとげ反撃を半減する！',
    price: 1320,
    atBonus: 16,
    mgBonus: 8,
    spBonus: 6,
    tier: 2,
    effect: 'FREEZE_STRIKE',
  },
  {
    id: 'w_berserk_halberd',
    kind: 'WEAPON',
    name: '戦神のハルバード',
    flavor: '重厚な戦斧槍。必殺の会心率+25%＆ぼうぎょ中の敵に+20%大ダメージ！',
    price: 1380,
    atBonus: 18,
    mgBonus: 2,
    spBonus: 6,
    tier: 2,
    effect: 'BERSERK_BLADE',
  },
  {
    id: 'w_fortune_rod',
    kind: 'WEAPON',
    name: 'フォーチュンロッド',
    flavor: '黄金の幸運を呼び込む杖。受け取る相乗り配当が+25%増える！',
    price: 2100,
    atBonus: 21,
    mgBonus: 23,
    spBonus: 12,
    tier: 3,
    effect: 'DIVIDEND_BOOST',
  },
  {
    id: 'w_celestial_diceblade',
    kind: 'WEAPON',
    name: '星詠みのダイス剣',
    flavor: '運命のサイコロを操る魔剣。25%の確率でダイスが+1個増える！',
    price: 2250,
    atBonus: 25,
    mgBonus: 14,
    spBonus: 14,
    tier: 3,
    effect: 'LUCKY_DICE',
  },
  {
    id: 'w_zephyr_spear',
    kind: 'WEAPON',
    name: '神風の槍',
    flavor: '追い風を巻き起こす聖槍。30%の確率で移動歩数が+2歩増える！',
    price: 2200,
    atBonus: 26,
    mgBonus: 10,
    spBonus: 18,
    tier: 3,
    effect: 'WIND_STEP',
  },
  {
    id: 'w_glacier_scythe',
    kind: 'WEAPON',
    name: '絶対零度の大鎌',
    flavor: 'すべてを凍てつかせる氷鎌。物理攻撃+15%＆相手のとげ反撃を半減！',
    price: 2350,
    atBonus: 27,
    mgBonus: 18,
    spBonus: 11,
    tier: 3,
    effect: 'FREEZE_STRIKE',
  },
  {
    id: 'w_valkyrie_bow',
    kind: 'WEAPON',
    name: 'ワルキューレの聖弓',
    flavor: '戦乙女が愛用した白銀の弓。バトル勝利時の獲得EXPが1.5倍になる！',
    price: 2300,
    atBonus: 24,
    mgBonus: 16,
    spBonus: 17,
    tier: 3,
    effect: 'EXP_BOOST',
  },
  {
    id: 'w_monopoly_crownblade',
    kind: 'WEAPON',
    name: '独占王の聖剣',
    flavor: '領土を拡げる王者の聖剣。空き店の購入価格が常に10%OFF！',
    price: 2650,
    atBonus: 29,
    mgBonus: 18,
    spBonus: 12,
    tier: 3,
    effect: 'SHOP_DISCOUNT',
  },
  {
    id: 'w_tycoon_grimoire',
    kind: 'WEAPON',
    name: '大富豪の魔導書',
    flavor: '巨万の富を錬成する秘伝書。相乗り配当の受取額が+25%アップ！',
    price: 2720,
    atBonus: 18,
    mgBonus: 34,
    spBonus: 12,
    tier: 3,
    effect: 'DIVIDEND_BOOST',
  },
  {
    id: 'w_chaos_greatsword',
    kind: 'WEAPON',
    name: '魔剣カオスブレイド',
    flavor: '破滅の闘気を纏う大剣。必殺会心+25%＆ガード中の敵へ+20%大打撃！',
    price: 2880,
    atBonus: 36,
    mgBonus: 12,
    spBonus: 9,
    tier: 3,
    effect: 'BERSERK_BLADE',
  },
  {
    id: 'w_heavenly_fan',
    kind: 'WEAPON',
    name: 'てんくうの扇',
    flavor: '相場の風を読み切る神扇。株の購入価格が常に8%OFFになる！',
    price: 2560,
    atBonus: 25,
    mgBonus: 26,
    spBonus: 16,
    tier: 3,
    effect: 'STOCK_DISCOUNT',
  },
  {
    id: 'w_galaxy_blade',
    kind: 'WEAPON',
    name: 'ぎんがのつるぎ',
    flavor: '星屑の輝きで防御貫通・会心・HP吸収を同時に発揮する銀河の至宝。',
    price: 2980,
    atBonus: 34,
    mgBonus: 22,
    spBonus: 16,
    tier: 3,
    effect: 'TRIPLE_BREAKER',
  },
  // 魔王変身専用 UR武器（通常抽選・ショップ除外）
  {
    id: 'w_shin_maou_gouryuuken',
    kind: 'WEAPON',
    name: '真魔豪龍剣',
    flavor: '魔王契約者のみが手にする究極の魔剣。防御貫通・会心+30%・必殺+25%・与ダメ25%HP吸収！',
    price: 3200,
    atBonus: 38,
    mgBonus: 24,
    spBonus: 14,
    tier: 3,
    effect: 'MAOU_DRAGON_BLADE',
    exclusive: true,
  },
  // 特攻・ユニーク新非売品武器 13種
  {
    id: 'w_dragon_killer',
    kind: 'WEAPON',
    name: 'ドラゴンキラー',
    flavor: '竜鱗を断つ対竜の剣。ドラゴン職や竜系モンスター/ボスへの与ダメージが1.7倍！',
    price: 1350,
    atBonus: 17,
    mgBonus: 4,
    spBonus: 7,
    tier: 2,
    effect: 'DRAGON_SLAYER',
  },
  {
    id: 'w_wyrm_bane_lance',
    kind: 'WEAPON',
    name: '竜王殺しの聖槍',
    flavor: '古の竜王を討ち取った伝説の聖槍。竜族への与ダメージが1.7倍に跳ね上がる！',
    price: 2780,
    atBonus: 33,
    mgBonus: 14,
    spBonus: 14,
    tier: 3,
    effect: 'DRAGON_SLAYER',
  },
  {
    id: 'w_metal_buster',
    kind: 'WEAPON',
    name: 'メタスラ斬りの剣',
    flavor: '硬い金属装甲を貫通！はぐれメタルの軽減を無効化し、メタル系へ与ダメ1.65倍＆必中！',
    price: 1360,
    atBonus: 16,
    mgBonus: 5,
    spBonus: 11,
    tier: 2,
    effect: 'METAL_SLAYER',
  },
  {
    id: 'w_silver_piercer',
    kind: 'WEAPON',
    name: 'はぐれ殺しの銀槍',
    flavor: '白銀の防壁すら貫く究極対メタル槍。はぐれメタルの軽減無効＋メタル系へ1.65倍＆必中！',
    price: 2760,
    atBonus: 31,
    mgBonus: 15,
    spBonus: 18,
    tier: 3,
    effect: 'METAL_SLAYER',
  },
  {
    id: 'w_boss_hunter_axe',
    kind: 'WEAPON',
    name: '討伐者の大斧',
    flavor: '巨大な脅威に立ち向かう大斧。フィールドボスと魔王への与ダメージが1.55倍！',
    price: 1420,
    atBonus: 19,
    mgBonus: 2,
    spBonus: 5,
    tier: 2,
    effect: 'BOSS_SLAYER',
  },
  {
    id: 'w_godslayer_blade',
    kind: 'WEAPON',
    name: '神殺しの聖剣',
    flavor: '強大なボスや魔王を討つために鍛えられた至高の聖剣。対ボス・魔王与ダメ1.55倍！',
    price: 2890,
    atBonus: 35,
    mgBonus: 20,
    spBonus: 13,
    tier: 3,
    effect: 'BOSS_SLAYER',
  },
  {
    id: 'w_giant_slayer',
    kind: 'WEAPON',
    name: 'ジャイアントキラー',
    flavor: '下剋上の刃。自分より戦闘力または総資産が高い相手に対して与ダメージが+40%！',
    price: 1290,
    atBonus: 15,
    mgBonus: 6,
    spBonus: 9,
    tier: 2,
    effect: 'GIANT_KILLER',
  },
  {
    id: 'w_execution_blade',
    kind: 'WEAPON',
    name: '処刑人の黒刃',
    flavor: '弱った獲物を確実に仕留める黒刃。相手HP45%以下で与ダメージ+45%！',
    price: 1340,
    atBonus: 17,
    mgBonus: 6,
    spBonus: 8,
    tier: 2,
    effect: 'EXECUTIONER',
  },
  {
    id: 'w_storm_scimitar',
    kind: 'WEAPON',
    name: '疾風連撃の曲刀',
    flavor: '戦いが長引くほど斬れ味が増す魔曲刀。バトルのラウンドごとに与ダメ+18%加速！',
    price: 2240,
    atBonus: 24,
    mgBonus: 12,
    spBonus: 16,
    tier: 3,
    effect: 'COMBO_STORM',
  },
  {
    id: 'w_aegis_breaker',
    kind: 'WEAPON',
    name: '破邪の魔刃',
    flavor: 'あらゆる守りを砕く魔刃。全与ダメ+15%に加え、相手のぼうぎょ・バリア軽減を貫通！',
    price: 2320,
    atBonus: 26,
    mgBonus: 18,
    spBonus: 12,
    tier: 3,
    effect: 'BARRIER_BREAKER',
  },
  {
    id: 'w_crest_rapier',
    kind: 'WEAPON',
    name: '紋章狩りの細剣',
    flavor: '未所持マーク数×8%の火力UP＆マークマスに止まるたびボーナス +150G を獲得！',
    price: 2180,
    atBonus: 22,
    mgBonus: 16,
    spBonus: 16,
    tier: 3,
    effect: 'MARK_HUNTER',
  },
  {
    id: 'w_cursed_katana',
    kind: 'WEAPON',
    name: '妖刀ムラマサ・改',
    flavor: '禍々しい妖気を放つ妖刀。物理攻撃命中時に固定+8追加ダメ＆PvP時相手の現金を100G削る！',
    price: 2390,
    atBonus: 28,
    mgBonus: 12,
    spBonus: 14,
    tier: 3,
    effect: 'CURSE_BLADE',
  },
  {
    id: 'w_eclipse_reaper',
    kind: 'WEAPON',
    name: '終焉の処刑大鎌',
    flavor: '死神の波動を宿した究極の大鎌。相手HP45%以下で与ダメージ+45%の絶大火力！',
    price: 2820,
    atBonus: 34,
    mgBonus: 22,
    spBonus: 12,
    tier: 3,
    effect: 'EXECUTIONER',
  },
  // 第5弾 追加希少武器8本
  {
    id: 'w_pirate_cutlass',
    kind: 'WEAPON',
    name: '海賊王のカットラス',
    flavor: '七つの海を制した大海賊の曲刀。攻撃命中で相手からGを強奪する！',
    price: 1280,
    atBonus: 17,
    mgBonus: 4,
    spBonus: 12,
    tier: 2,
    effect: 'GOLD_STEAL',
  },
  {
    id: 'w_ranger_longbow',
    kind: 'WEAPON',
    name: '翠風のロングボウ',
    flavor: '風の加護を纏う長弓。30%の確率で移動歩数が+2歩増える！',
    price: 1310,
    atBonus: 15,
    mgBonus: 8,
    spBonus: 14,
    tier: 2,
    effect: 'WIND_STEP',
  },
  {
    id: 'w_dancer_warfan',
    kind: 'WEAPON',
    name: '魅惑の戦扇',
    flavor: '舞踏の魔力を秘めた豪華な戦扇。25%の確率でサイコロが+1個増える！',
    price: 1380,
    atBonus: 14,
    mgBonus: 14,
    spBonus: 15,
    tier: 2,
    effect: 'LUCKY_DICE',
  },
  {
    id: 'w_grand_sage_staff',
    kind: 'WEAPON',
    name: '大賢者の戦杖',
    flavor: '古の真理を刻んだ究極の杖。魔法攻撃と通常戦を高い次元で両立する！',
    price: 2560,
    atBonus: 20,
    mgBonus: 38,
    spBonus: 16,
    tier: 3,
    effect: 'MAGIC_BLADE',
  },
  {
    id: 'w_killer_machine_blade',
    kind: 'WEAPON',
    name: 'キラーマシンの双剣',
    flavor: '高速二連撃を叩き込む機械兵の双刃。通常・必殺で+35%の追撃が発生！',
    price: 2680,
    atBonus: 30,
    mgBonus: 8,
    spBonus: 22,
    tier: 3,
    effect: 'DOUBLE_STRIKE',
  },
  {
    id: 'w_dark_knight_greatsword',
    kind: 'WEAPON',
    name: '漆黒の魔大剣',
    flavor: '魔剣士の魂を宿す黒き大剣。与ダメージに応じてHPを吸収する！',
    price: 2620,
    atBonus: 32,
    mgBonus: 18,
    spBonus: 10,
    tier: 3,
    effect: 'LIFESTEAL',
  },
  {
    id: 'w_frostflame_twin',
    kind: 'WEAPON',
    name: '氷炎の双剣',
    flavor: '炎と氷の精霊を宿した秘剣。物理与ダメ+15%＆相手のとげ反撃ダメージ半減！',
    price: 2480,
    atBonus: 29,
    mgBonus: 18,
    spBonus: 17,
    tier: 3,
    effect: 'FREEZE_STRIKE',
  },
  {
    id: 'w_star_king_scepter',
    kind: 'WEAPON',
    name: '星王の王笏',
    flavor: '星々の紋章を司る神聖な王笏。未所持マークが多いほど火力が上がり通過時+150G！',
    price: 2520,
    atBonus: 25,
    mgBonus: 26,
    spBonus: 16,
    tier: 3,
    effect: 'MARK_HUNTER',
  },
];

export const ARMORS: ArmorItem[] = [
  {
    id: 'a_shadow_cloak',
    kind: 'ARMOR',
    name: 'たびびとのふく',
    flavor: '軽くて動きやすい旅の服。敵の攻撃を少し避けやすくなる。',
    price: 320,
    dfBonus: 5,
    hpBonus: 12,
    mgBonus: 1,
    tier: 1,
    effect: 'EVADE_UP',
  },
  {
    id: 'a_crimson_mail',
    kind: 'ARMOR',
    name: 'かわのよろい',
    flavor: '丈夫な革で作られた定番の鎧。しっかり身を守ってくれる。',
    price: 380,
    dfBonus: 8,
    hpBonus: 18,
    mgBonus: 0,
    tier: 1,
    effect: 'NONE',
  },
  {
    id: 'a_astral_robe',
    kind: 'ARMOR',
    name: 'まほうのローブ',
    flavor: '魔法の糸で編まれた服。魔法防御と魔力を同時に高める。',
    price: 420,
    dfBonus: 5,
    hpBonus: 14,
    mgBonus: 6,
    tier: 1,
    effect: 'MAGIC_GUARD',
  },
  {
    id: 'a_silver_brigandine',
    kind: 'ARMOR',
    name: 'くさりかたびら',
    flavor: '金属の輪を編み込んだ防具。バランスが良く呪いにも強い。',
    price: 480,
    dfBonus: 9,
    hpBonus: 20,
    mgBonus: 2,
    tier: 1,
    effect: 'CURSE_RESIST',
  },
  {
    id: 'a_abyss_coat',
    kind: 'ARMOR',
    name: 'てつのよろい',
    flavor: '頑丈な鉄製のよろい。攻撃呪文のダメージも少し軽くする。',
    price: 950,
    dfBonus: 14,
    hpBonus: 32,
    mgBonus: 6,
    tier: 2,
    effect: 'MAGIC_GUARD',
  },
  {
    id: 'a_aegis_plate',
    kind: 'ARMOR',
    name: 'はがねのよろい',
    flavor: 'きたえ抜かれた鋼の重鎧。物理防御が大きくアップする。',
    price: 1050,
    dfBonus: 19,
    hpBonus: 40,
    mgBonus: 2,
    tier: 2,
    effect: 'NONE',
  },
  {
    id: 'a_rose_dress',
    kind: 'ARMOR',
    name: 'とげのよろい',
    flavor: '鋭いとげがついた鎧。攻撃してきた相手に反射ダメージを与える。',
    price: 1100,
    dfBonus: 15,
    hpBonus: 34,
    mgBonus: 7,
    tier: 2,
    effect: 'THORNS',
  },
  {
    id: 'a_thunder_haori',
    kind: 'ARMOR',
    name: 'みかわしのふく',
    flavor: '身のこなしを軽くするマント。相手の攻撃を避けやすくなる。',
    price: 1080,
    dfBonus: 13,
    hpBonus: 30,
    mgBonus: 8,
    tier: 2,
    effect: 'EVADE_UP',
  },
  {
    id: 'a_void_mantle',
    kind: 'ARMOR',
    name: 'まほうのよろい',
    flavor: '呪文や悪い効果を防ぐ不思議な鎧。防御力と魔力も上がる。',
    price: 1200,
    dfBonus: 16,
    hpBonus: 36,
    mgBonus: 10,
    tier: 2,
    effect: 'CURSE_RESIST',
  },
  {
    id: 'a_phoenix_robe',
    kind: 'ARMOR',
    name: 'ほのおのよろい',
    flavor: 'あたたかい炎の力で、毎ターン少しずつHPが回復する名鎧。',
    price: 1950,
    dfBonus: 22,
    hpBonus: 55,
    mgBonus: 14,
    tier: 3,
    effect: 'REGEN',
  },
  {
    id: 'a_valhalla_armor',
    kind: 'ARMOR',
    name: 'シルバーメイル',
    flavor: '聖なる銀で作られた輝く鎧。攻撃も呪文もしっかり防ぐ。',
    price: 2250,
    dfBonus: 30,
    hpBonus: 70,
    mgBonus: 8,
    tier: 3,
    effect: 'MAGIC_GUARD',
  },
  {
    id: 'a_demon_eclipse',
    kind: 'ARMOR',
    name: 'まじんのよろい',
    flavor: 'とても硬く、近寄って殴った敵にとげ反撃でダメージを返す重鎧。',
    price: 2300,
    dfBonus: 26,
    hpBonus: 65,
    mgBonus: 16,
    tier: 3,
    effect: 'THORNS',
  },
  {
    id: 'a_celestial_cloak',
    kind: 'ARMOR',
    name: 'みずのはごろも',
    flavor: '伝説の羽衣。驚くほど軽く、高い回避力と魔力を誇る。',
    price: 2150,
    dfBonus: 24,
    hpBonus: 58,
    mgBonus: 15,
    tier: 3,
    effect: 'EVADE_UP',
  },
  {
    id: 'a_genesis_aegis',
    kind: 'ARMOR',
    name: 'ひかりのよろい',
    flavor: '王者にふさわしい最強の鎧。圧倒的な守りと毎ターン回復を誇る。',
    price: 2600,
    dfBonus: 34,
    hpBonus: 85,
    mgBonus: 15,
    tier: 3,
    effect: 'REGEN',
  },
  {
    id: 'a_eldorado_plate',
    kind: 'ARMOR',
    name: 'ゴールドメイル',
    flavor: '攻撃を受けるたびに保険金として +60G が自動でもらえる商人の鎧。',
    price: 1120,
    dfBonus: 15,
    hpBonus: 34,
    mgBonus: 4,
    tier: 2,
    effect: 'GOLD_GUARD',
  },
  {
    id: 'a_reflector_coat',
    kind: 'ARMOR',
    name: 'ミラーアーマー',
    flavor: '鏡のようにピカピカの鎧。カウンターや魔法バリアの反撃威力が+45%アップ。',
    price: 2050,
    dfBonus: 23,
    hpBonus: 54,
    mgBonus: 14,
    tier: 3,
    effect: 'COUNTER_BOOST',
  },
  // 非売品レア防具 16種追加（特殊・経済・生存効果付き）
  {
    id: 'a_winged_boots',
    kind: 'ARMOR',
    name: 'はやてのブーツ鎧',
    flavor: '羽根飾りのついた軽鎧。20%の確率でダイスが+1個増える！',
    price: 1120,
    dfBonus: 12,
    hpBonus: 28,
    mgBonus: 5,
    tier: 2,
    effect: 'DICE_BOOTS',
  },
  {
    id: 'a_negotiator_coat',
    kind: 'ARMOR',
    name: '外交官のコート',
    flavor: '商談の達人が着る礼服。他人の店・関所で払う買い物料を15%軽減！',
    price: 1160,
    dfBonus: 13,
    hpBonus: 32,
    mgBonus: 8,
    tier: 2,
    effect: 'FEE_GUARD',
  },
  {
    id: 'a_lucky_tunic',
    kind: 'ARMOR',
    name: '金のタキシード',
    flavor: '富を呼び込む黄金の衣装。自分のターン開始時に自動で +80G を獲得！',
    price: 1180,
    dfBonus: 12,
    hpBonus: 30,
    mgBonus: 7,
    tier: 2,
    effect: 'TURN_INCOME',
  },
  {
    id: 'a_scholar_mantle',
    kind: 'ARMOR',
    name: '修行者のマント',
    flavor: '修練の効率を高める外套。バトル勝利時の獲得EXPが+35%アップ！',
    price: 1240,
    dfBonus: 14,
    hpBonus: 34,
    mgBonus: 10,
    tier: 2,
    effect: 'EXP_ARMOR',
  },
  {
    id: 'a_guts_vest',
    kind: 'ARMOR',
    name: 'ふみとどまりの胸当て',
    flavor: '不屈の魂を宿す防具。HP50%以上で受けた致死ダメージをHP1で耐える！',
    price: 1290,
    dfBonus: 15,
    hpBonus: 40,
    mgBonus: 4,
    tier: 2,
    effect: 'ENDURE_GUARD',
  },
  {
    id: 'a_spike_mail',
    kind: 'ARMOR',
    name: 'スパイクメイル',
    flavor: '鋭い棘を備えた重鎧。ぼうぎょ時の軽減強化＋物理被弾で25%とげ反撃！',
    price: 1340,
    dfBonus: 17,
    hpBonus: 36,
    mgBonus: 4,
    tier: 2,
    effect: 'SPIKE_SHIELD',
  },
  {
    id: 'a_royal_circlet_armor',
    kind: 'ARMOR',
    name: '王冠の聖鎧',
    flavor: '王家の紋章が刻まれた鎧。銀行でもらえるサラリーが+15%増加する！',
    price: 2150,
    dfBonus: 24,
    hpBonus: 60,
    mgBonus: 12,
    tier: 3,
    effect: 'SALARY_CROWN',
  },
  {
    id: 'a_hermes_greaves',
    kind: 'ARMOR',
    name: 'ヘルメスの疾風鎧',
    flavor: '旅神の加護を宿した聖鎧。20%の確率でダイスが+1個増える！',
    price: 2100,
    dfBonus: 22,
    hpBonus: 56,
    mgBonus: 12,
    tier: 3,
    effect: 'DICE_BOOTS',
  },
  {
    id: 'a_diplomat_cloak',
    kind: 'ARMOR',
    name: '大商人のマント',
    flavor: '諸国の通行手形を備えた豪奢な外套。他人の店の買い物料を15%軽減！',
    price: 2220,
    dfBonus: 24,
    hpBonus: 62,
    mgBonus: 15,
    tier: 3,
    effect: 'FEE_GUARD',
  },
  {
    id: 'a_alchemy_robe',
    kind: 'ARMOR',
    name: '錬金術師のローブ',
    flavor: '魔力から黄金を生み出す秘儀の法衣。自分のターン開始時に +80G！',
    price: 2280,
    dfBonus: 21,
    hpBonus: 58,
    mgBonus: 22,
    tier: 3,
    effect: 'TURN_INCOME',
  },
  {
    id: 'a_zenith_buckler',
    kind: 'ARMOR',
    name: '守護天の重鎧',
    flavor: '無数の棘と鉄壁を誇る守護鎧。ぼうぎょ強化＋25%のとげ反撃！',
    price: 2360,
    dfBonus: 28,
    hpBonus: 72,
    mgBonus: 10,
    tier: 3,
    effect: 'SPIKE_SHIELD',
  },
  {
    id: 'a_dragon_scale_mail',
    kind: 'ARMOR',
    name: 'ドラゴンメイル',
    flavor: '伝説の竜鱗で鍛えた鎧。HP50%以上で受けた致死攻撃を必ずHP1で耐える！',
    price: 2620,
    dfBonus: 32,
    hpBonus: 80,
    mgBonus: 14,
    tier: 3,
    effect: 'ENDURE_GUARD',
  },
  {
    id: 'a_emperor_robe',
    kind: 'ARMOR',
    name: '皇帝の祝祭衣',
    flavor: '黄金帝国を象徴する礼装。銀行のサラリー支給額が+15%増加！',
    price: 2700,
    dfBonus: 27,
    hpBonus: 75,
    mgBonus: 24,
    tier: 3,
    effect: 'SALARY_CROWN',
  },
  {
    id: 'a_angel_dress',
    kind: 'ARMOR',
    name: '天使のドレス',
    flavor: '祝福の羽根が舞う聖衣。バトル勝利時の獲得EXPが+35%アップ！',
    price: 2580,
    dfBonus: 26,
    hpBonus: 68,
    mgBonus: 22,
    tier: 3,
    effect: 'EXP_ARMOR',
  },
  {
    id: 'a_orichalcum_plate',
    kind: 'ARMOR',
    name: 'オリハルコンの鎧',
    flavor: '奇跡の金属で鍛え上げた究極重鎧。圧巻の防御力と毎ターン回復！',
    price: 2850,
    dfBonus: 36,
    hpBonus: 90,
    mgBonus: 16,
    tier: 3,
    effect: 'REGEN',
  },
  {
    id: 'a_eternal_vestments',
    kind: 'ARMOR',
    name: 'しんわのよろい',
    flavor: '神代の知恵を刻んだ伝説の鎧。極めて堅固な守りに加え買い物料-15%！',
    price: 2950,
    dfBonus: 35,
    hpBonus: 88,
    mgBonus: 20,
    tier: 3,
    effect: 'FEE_GUARD',
  },
  // 第5弾 追加希少防具8着
  {
    id: 'a_pirate_captain_coat',
    kind: 'ARMOR',
    name: '海賊王のロングコート',
    flavor: '荒波を越える歴戦の船長コート。被弾時に+60Gの海賊保険が発動する！',
    price: 1180,
    dfBonus: 16,
    hpBonus: 42,
    mgBonus: 6,
    tier: 2,
    effect: 'GOLD_GUARD',
  },
  {
    id: 'a_beastmaster_hide',
    kind: 'ARMOR',
    name: 'まもの王の皮鎧',
    flavor: '野獣の闘気を纏う野性的な鎧。カウンター＆バリア反射の威力を+45%強化！',
    price: 1260,
    dfBonus: 17,
    hpBonus: 45,
    mgBonus: 6,
    tier: 2,
    effect: 'COUNTER_BOOST',
  },
  {
    id: 'a_dancer_star_dress',
    kind: 'ARMOR',
    name: '星降りの舞姫衣装',
    flavor: '軽やかなステップを誘う奇跡の衣装。20%の確率でサイコロが+1個増える！',
    price: 1320,
    dfBonus: 15,
    hpBonus: 38,
    mgBonus: 12,
    tier: 2,
    effect: 'DICE_BOOTS',
  },
  {
    id: 'a_tarot_astro_robe',
    kind: 'ARMOR',
    name: '星詠みのローブ',
    flavor: '星の加護で災いを退ける聖衣。呪いと妨害魔法を和らげる！',
    price: 1240,
    dfBonus: 15,
    hpBonus: 40,
    mgBonus: 16,
    tier: 2,
    effect: 'CURSE_RESIST',
  },
  {
    id: 'a_dark_knight_mantle',
    kind: 'ARMOR',
    name: '暗黒の黒マント',
    flavor: '闇の棘を纏った魔剣士の鎧。攻めてきた敵に鋭いとげ反撃を浴びせる！',
    price: 2380,
    dfBonus: 28,
    hpBonus: 70,
    mgBonus: 18,
    tier: 3,
    effect: 'THORNS',
  },
  {
    id: 'a_metal_king_armor',
    kind: 'ARMOR',
    name: 'メタルキングの鎧',
    flavor: '伝説の白銀金属で鍛え上げた鎧。魔法攻撃も大きく軽減する最高級の防御力！',
    price: 2840,
    dfBonus: 38,
    hpBonus: 82,
    mgBonus: 16,
    tier: 3,
    effect: 'MAGIC_GUARD',
  },
  {
    id: 'a_killer_machine_plate',
    kind: 'ARMOR',
    name: '機械兵団の重装甲',
    flavor: '鋼鉄と迎撃棘を備えた機械装甲。ぼうぎょ強化＋25%のとげ反撃！',
    price: 2560,
    dfBonus: 33,
    hpBonus: 78,
    mgBonus: 8,
    tier: 3,
    effect: 'SPIKE_SHIELD',
  },
  {
    id: 'a_saint_king_aegis',
    kind: 'ARMOR',
    name: '聖王の大鎧',
    flavor: '聖王の祝福を宿す純白の守護鎧。HP50%以上で致死ダメージをHP1で踏みとどまる！',
    price: 2740,
    dfBonus: 34,
    hpBonus: 86,
    mgBonus: 18,
    tier: 3,
    effect: 'ENDURE_GUARD',
  },
  // 魔王変身専用 UR防具（通常抽選・ショップ除外）
  {
    id: 'a_shin_maou_dark_armor',
    kind: 'ARMOR',
    name: '真魔皇の黒鎧',
    flavor: '魔王の魔力が生み出した漆黒の絶対鎧。全被ダメ-18%＋防御強化＋HP50%以上で致死攻撃をHP1で耐える！',
    price: 3200,
    dfBonus: 40,
    hpBonus: 110,
    mgBonus: 22,
    tier: 3,
    effect: 'MAOU_DARK_ARMOR',
    exclusive: true,
  },
];

export const ATTACK_SPELLS: AttackSpell[] = [
  {
    id: 'as_hell_flame',
    kind: 'ATTACK_SPELL',
    name: 'ファイア',
    flavor: '燃え上がる炎の玉を放つ基本の攻撃呪文。',
    price: 300,
    power: 18,
    tier: 1,
  },
  {
    id: 'as_thunder_judge',
    kind: 'ATTACK_SPELL',
    name: 'サンダー',
    flavor: '空から雷を落として敵を攻撃する呪文。',
    price: 420,
    power: 23,
    tier: 1,
  },
  {
    id: 'as_soul_drain',
    kind: 'ATTACK_SPELL',
    name: 'ドレイン',
    flavor: '相手のHPを吸い取って自分を回復する便利な呪文。',
    price: 680,
    power: 22,
    tier: 2,
    lifestealRatio: 0.45,
  },
  {
    id: 'as_cocytus',
    kind: 'ATTACK_SPELL',
    name: 'ブリザード',
    flavor: '激しい吹雪を呼び出し、相手を大きく凍らせる中級呪文。',
    price: 850,
    power: 30,
    tier: 2,
  },
  {
    id: 'as_dimension_slash',
    kind: 'ATTACK_SPELL',
    name: 'ソニックブレード',
    flavor: '風の刃で敵の魔法バリアを一部すり抜けて攻撃する呪文。',
    price: 1100,
    power: 33,
    tier: 2,
    ignoreBarrier: true,
  },
  {
    id: 'as_blood_nova',
    kind: 'ATTACK_SPELL',
    name: 'メガドレイン',
    flavor: '大ダメージを与えながらHPもしっかり吸い取る上級呪文。',
    price: 1450,
    power: 38,
    tier: 3,
    lifestealRatio: 0.35,
  },
  {
    id: 'as_abyss_megido',
    kind: 'ATTACK_SPELL',
    name: 'ギガファイア',
    flavor: '巨大な炎の柱で相手を包み込む最上級の攻撃呪文。',
    price: 1800,
    power: 48,
    tier: 3,
  },
  {
    id: 'as_eclipse_ray',
    kind: 'ATTACK_SPELL',
    name: 'ギガサンダー',
    flavor: 'すさまじい稲妻を落とし、魔法バリアを貫いて攻撃する最上級呪文。',
    price: 2100,
    power: 46,
    tier: 3,
    ignoreBarrier: true,
  },
  {
    id: 'as_gravity_zero',
    kind: 'ATTACK_SPELL',
    name: 'グラビティ',
    flavor: '重力の力で相手の現在HPの22%を追加で削る割合呪文。',
    price: 980,
    power: 24,
    tier: 2,
    effect: 'GRAVITY',
  },
  {
    id: 'as_money_meteor',
    kind: 'ATTACK_SPELL',
    name: 'ゴールドシャワー',
    flavor: '最大150Gを飛ばして大ダメージを与えるお金持ち向けの派手な呪文。',
    price: 1050,
    power: 28,
    tier: 2,
    effect: 'MONEY_METEOR',
  },
  {
    id: 'as_judgement_end',
    kind: 'ATTACK_SPELL',
    name: 'ギガブレイク',
    flavor: 'バリア貫通＆相手の守りを半減して叩き込む最強の呪文。',
    price: 2350,
    power: 52,
    tier: 3,
    ignoreBarrier: true,
    effect: 'JUDGEMENT',
  },
  // 第5弾 追加攻撃呪文6種
  {
    id: 'as_iora',
    kind: 'ATTACK_SPELL',
    name: 'イオラ',
    flavor: '光の爆発を起こして相手を吹き飛ばす、店でも買える頼れる中級呪文。',
    price: 920,
    power: 31,
    tier: 2,
  },
  {
    id: 'as_raidein',
    kind: 'ATTACK_SPELL',
    name: 'ライデイン',
    flavor: '聖なる電撃がバリアを一部すり抜ける、店でも買える勇者系の中級電撃呪文。',
    price: 1180,
    power: 35,
    tier: 2,
    ignoreBarrier: true,
  },
  {
    id: 'as_iogrande',
    kind: 'ATTACK_SPELL',
    name: 'イオグランデ',
    flavor: '天地を揺るがす超極大の閃光爆発を放つ、非売品の最上級爆裂呪文。',
    price: 2150,
    power: 50,
    tier: 3,
  },
  {
    id: 'as_gigadein',
    kind: 'ATTACK_SPELL',
    name: 'ギガデイン',
    flavor: '邪悪をも打ち砕く神雷を落とし、相手の魔法バリアを貫通する最上級呪文。',
    price: 2280,
    power: 49,
    tier: 3,
    ignoreBarrier: true,
  },
  {
    id: 'as_medroa',
    kind: 'ATTACK_SPELL',
    name: 'メドローア',
    flavor: '炎と氷の極大魔力を一点に収束し、バリア貫通＆相手DF30%無視の消滅光線を放つ！',
    price: 2550,
    power: 54,
    tier: 3,
    ignoreBarrier: true,
    effect: 'MEDROA',
  },
  {
    id: 'as_madante',
    kind: 'ATTACK_SPELL',
    name: 'マダンテ',
    flavor: '全魔力を解放し、さらに最大HPの12%を追加威力に乗せて放つ究極奥義呪文！',
    price: 2700,
    power: 58,
    tier: 3,
    ignoreBarrier: true,
    effect: 'MADANTE',
  },
];

export const DEFENSE_SPELLS: DefenseSpell[] = [
  {
    id: 'ds_arc_barrier',
    kind: 'DEFENSE_SPELL',
    name: 'マジックバリア',
    flavor: '光の壁を作って、相手の攻撃呪文をぐっと弱める防御呪文。',
    price: 280,
    reductionRatio: 0.65,
    reflectRatio: 0.15,
    tier: 1,
  },
  {
    id: 'ds_void_veil',
    kind: 'DEFENSE_SPELL',
    name: 'マジックガード',
    flavor: '魔法の守りを固め、受けた呪文ダメージを大きく減らす。',
    price: 550,
    reductionRatio: 0.72,
    reflectRatio: 0.2,
    tier: 2,
  },
  {
    id: 'ds_reflect_mirror',
    kind: 'DEFENSE_SPELL',
    name: 'ミラーシールド',
    flavor: '鏡の盾で敵の呪文を跳ね返し、相手に反射ダメージを与える。',
    price: 820,
    reductionRatio: 0.7,
    reflectRatio: 0.45,
    tier: 2,
  },
  {
    id: 'ds_sanctuary_echo',
    kind: 'DEFENSE_SPELL',
    name: '聖なるバリア',
    flavor: '聖なる光でほとんどの呪文ダメージを防ぐ上級防御呪文。',
    price: 1150,
    reductionRatio: 0.82,
    reflectRatio: 0.3,
    tier: 2,
  },
  {
    id: 'ds_aegis_wall',
    kind: 'DEFENSE_SPELL',
    name: '大魔導バリア',
    flavor: '極めて硬い魔法の壁。強力な反射ダメージも返せる。',
    price: 1500,
    reductionRatio: 0.85,
    reflectRatio: 0.5,
    tier: 3,
  },
  {
    id: 'ds_astral_veil',
    kind: 'DEFENSE_SPELL',
    name: 'スーパーミラー',
    flavor: '呪文を88%防いだうえに、65%の威力で跳ね返す最強の反射バリア。',
    price: 1900,
    reductionRatio: 0.88,
    reflectRatio: 0.65,
    tier: 3,
  },
  {
    id: 'ds_reverse_mirror',
    kind: 'DEFENSE_SPELL',
    name: 'カウンターバリア',
    flavor: '防御はほどほどに、相手へ50%の呪文反射で反撃するバリア。',
    price: 920,
    reductionRatio: 0.55,
    reflectRatio: 0.5,
    tier: 2,
  },
  {
    id: 'ds_abyss_eater',
    kind: 'DEFENSE_SPELL',
    name: 'マジックドレイン',
    flavor: '防いだ魔法ダメージの70%を自分のHP回復に変える特殊なバリア。',
    price: 1750,
    reductionRatio: 0.65,
    reflectRatio: 0.1,
    absorbHealRatio: 0.7,
    tier: 3,
  },
  // 第5弾 追加防御呪文4種
  {
    id: 'ds_fubaha_wall',
    kind: 'DEFENSE_SPELL',
    name: 'フバーハウォール',
    flavor: '炎や吹雪の呪文まで安定して75%軽減する、店でも買える堅実な防御呪文。',
    price: 780,
    reductionRatio: 0.75,
    reflectRatio: 0.25,
    tier: 2,
  },
  {
    id: 'ds_light_wall',
    kind: 'DEFENSE_SPELL',
    name: 'ホーリーシールド',
    flavor: '聖光の障壁で85%カットし、防いだダメージの40%を回復＆35%反射する神聖バリア！',
    price: 1820,
    reductionRatio: 0.85,
    reflectRatio: 0.35,
    absorbHealRatio: 0.4,
    tier: 3,
  },
  {
    id: 'ds_mahokanta_ex',
    kind: 'DEFENSE_SPELL',
    name: 'マホカンタ・極',
    flavor: '呪文を90%遮断しつつ、72%の極大威力で跳ね返す伝説の反撃鏡！',
    price: 2480,
    reductionRatio: 0.9,
    reflectRatio: 0.72,
    tier: 3,
  },
  {
    id: 'ds_astron',
    kind: 'DEFENSE_SPELL',
    name: 'アストロン',
    flavor: '身を聖なる鋼鉄へ変え、呪文ダメージを驚異の96%無効化する究極の鉄壁防御！',
    price: 2520,
    reductionRatio: 0.96,
    reflectRatio: 0.1,
    tier: 3,
  },
];

export const FIELD_SPELLS: FieldSpell[] = [
  {
    id: 'fs_meteo_inferno',
    kind: 'FIELD_SPELL',
    name: 'いんせき落とし',
    flavor: '選んだライバルに空から岩を落として大ダメージを与える。',
    price: 450,
    effect: 'DAMAGE',
    power: 35,
    needsTargetPlayer: true,
  },
  {
    id: 'fs_abyss_curse',
    kind: 'FIELD_SPELL',
    name: '店ののろい',
    flavor: '選んだ店1軒を3ターン呪って、通行料半減＆エリア株価を下げる。',
    price: 400,
    effect: 'CURSE_SHOP',
    power: 3,
    needsTargetTile: true,
  },
  {
    id: 'fs_gravity_bind',
    kind: 'FIELD_SPELL',
    name: 'あしどめ',
    flavor: '相手の足を重くし、2ターンのあいだサイコロを最大2歩に制限する。',
    price: 380,
    effect: 'BIND_DICE',
    power: 2,
    needsTargetPlayer: true,
  },
  {
    id: 'fs_insider_mirage',
    kind: 'FIELD_SPELL',
    name: '好景気のうわさ',
    flavor: '選んだエリアの人気を上げて、株価を +12G 急上昇させる！',
    price: 550,
    effect: 'STOCK_BOOM',
    power: 12,
    needsTargetArea: true,
  },
  {
    id: 'fs_black_crash',
    kind: 'FIELD_SPELL',
    name: '不景気のうわさ',
    flavor: '選んだエリアに悪い噂を流し、株価を -12G 下落させる。',
    price: 520,
    effect: 'STOCK_CRASH',
    power: 12,
    needsTargetArea: true,
  },
  {
    id: 'fs_shadow_steal',
    kind: 'FIELD_SPELL',
    name: 'アイテムどろぼう',
    flavor: '離れた相手が持っているアイテムを1つこっそり奪う。',
    price: 480,
    effect: 'STEAL_ITEM',
    power: 1,
    needsTargetPlayer: true,
  },
  {
    id: 'fs_chaos_teleport',
    kind: 'FIELD_SPELL',
    name: 'ルーラとばし',
    flavor: '選んだプレイヤーをマップのどこかへランダムに飛ばす。',
    price: 420,
    effect: 'TELEPORT_RANDOM',
    power: 1,
    needsTargetPlayer: true,
  },
  {
    id: 'fs_drain_mist',
    kind: 'FIELD_SPELL',
    name: 'ゴールドすいとる',
    flavor: '指定したライバルから所持金の12%を吸い取って自分のものにする。',
    price: 600,
    effect: 'DRAIN_CASH',
    power: 12,
    needsTargetPlayer: true,
  },
  {
    id: 'fs_seal_chain',
    kind: 'FIELD_SPELL',
    name: 'まほうふうじ',
    flavor: '相手のHPを25削り、さらに「いのりのゆびわ(身代わり)」も外す。',
    price: 500,
    effect: 'SEAL_MAGIC',
    power: 25,
    needsTargetPlayer: true,
  },
  {
    id: 'fs_dispel_light',
    kind: 'FIELD_SPELL',
    name: 'おはらいの光',
    flavor: '自分のダイス制限・恥ずかしい称号・自店の呪いをすべて消す。',
    price: 350,
    effect: 'DISPEL_SELF',
    power: 1,
  },
  {
    id: 'fs_position_swap',
    kind: 'FIELD_SPELL',
    name: '場所がえ',
    flavor: '選んだ他プレイヤーと自分のマス位置をそっくり入れ替える！',
    price: 520,
    effect: 'SWAP_POSITION',
    power: 1,
    needsTargetPlayer: true,
  },
  {
    id: 'fs_tax_storm',
    kind: 'FIELD_SPELL',
    name: 'トップ課税',
    flavor: 'いま総資産1位の相手から所持金12%（上限600G）を徴収して奪う。',
    price: 580,
    effect: 'TAX_STORM',
    power: 12,
  },
  {
    id: 'fs_chrono_dice',
    kind: 'FIELD_SPELL',
    name: 'ラッキーダイス',
    flavor: 'このターンのサイコロ出目をすべて最大値（6または8）に固定する！',
    price: 490,
    effect: 'MAX_DICE',
    power: 1,
  },
  // 第5弾 追加フィールド呪文4種
  {
    id: 'fs_bashirura',
    kind: 'FIELD_SPELL',
    name: 'バシルーラ・改',
    flavor: '指定した盤面のマスへ瞬時にワープ移動する便利な転移呪文！(移動後にそのマスを発動)',
    price: 620,
    effect: 'WARP_TO_SHOP',
    power: 1,
    needsTargetTile: true,
  },
  {
    id: 'fs_summon_monster',
    kind: 'FIELD_SPELL',
    name: 'まものよび',
    flavor: '指定した他人の店1軒に強敵モンスターを召喚！所有権を剥奪し、次に踏む者をバトルへ引きずり込む！',
    price: 760,
    effect: 'SUMMON_MONSTER',
    power: 2,
    needsTargetTile: true,
  },
  {
    id: 'fs_oomph',
    kind: 'FIELD_SPELL',
    name: 'バイキルト',
    flavor: '2ターンの間、自身のバトル与ダメージが+25%アップする闘気状態になる！',
    price: 520,
    effect: 'OOMPH_BUFF',
    power: 2,
  },
  {
    id: 'fs_gold_rain',
    kind: 'FIELD_SPELL',
    name: 'ゴールドシャワーの雨',
    flavor: '黄金の雨を降らせ、基本200G＋自分の所有店舗数×100G の臨時収入を得る！',
    price: 560,
    effect: 'GOLD_RAIN',
    power: 100,
  },
];

export const FIELD_ITEMS: FieldItem[] = [
  {
    id: 'it_twin_dice',
    kind: 'FIELD_ITEM',
    name: 'ダブルダイス',
    flavor: 'このターンのサイコロを2個いっしょに振れる便利な道具。',
    price: 220,
    effect: 'DOUBLE_DICE',
  },
  {
    id: 'it_triple_dice',
    kind: 'FIELD_ITEM',
    name: 'トリプルダイス',
    flavor: 'このターンのサイコロを3個いっしょに振れるすごい道具。',
    price: 420,
    effect: 'TRIPLE_DICE',
  },
  {
    id: 'it_dimension_key',
    kind: 'FIELD_ITEM',
    name: 'キメラのつばさ',
    flavor: 'マップ上の好きなマスへ一瞬で飛んで行動できる旅の翼。',
    price: 650,
    effect: 'WARP_ANY_SHOP',
    needsTargetTile: true,
  },
  {
    id: 'it_elixir',
    kind: 'FIELD_ITEM',
    name: 'せかいじゅのしずく',
    flavor: '使うと自分のHPをその場でまんたんに回復する秘薬。',
    price: 250,
    effect: 'HEAL_FULL',
  },
  {
    id: 'it_holy_drop',
    kind: 'FIELD_ITEM',
    name: 'せいすい',
    flavor: '自分のすべての店の呪いと、自分にかかった悪い効果をすべて消す。',
    price: 300,
    effect: 'CURE_CURSE',
  },
  {
    id: 'it_scapegoat',
    kind: 'FIELD_ITEM',
    name: 'いのりのゆびわ',
    flavor: '他プレイヤーの妨害魔法を1回だけ自動で防いでくれるお守り。',
    price: 340,
    effect: 'SHIELD',
  },
  {
    id: 'it_investor_ticket',
    kind: 'FIELD_ITEM',
    name: '増資の割引券',
    flavor: 'つぎに自分の店を増資するとき、半額で増資できるお得チケット。',
    price: 480,
    effect: 'STOCK_COUPON',
  },
  {
    id: 'it_lucky_coin',
    kind: 'FIELD_ITEM',
    name: 'ちいさな金貨袋',
    flavor: '開けるとすぐに 350G のお小遣いが手に入る袋。',
    price: 200,
    effect: 'LUCKY_COIN',
  },
  {
    id: 'it_smoke_bomb',
    kind: 'FIELD_ITEM',
    name: 'けむりだま',
    flavor: '自分についたダイス制限や恥ずかしい称号をすぐに消す。',
    price: 180,
    effect: 'SMOKE_BOMB',
  },
  {
    id: 'it_exp_crystal',
    kind: 'FIELD_ITEM',
    name: 'メタルのたね',
    flavor: '食べると一気に経験値 +120EXP がもらえてレベルアップに近づく！',
    price: 450,
    effect: 'EXP_CRYSTAL',
  },
];

export const ALL_CATALOG_ITEMS: EquipmentOrSpell[] = [
  ...WEAPONS,
  ...ARMORS,
  ...ATTACK_SPELLS,
  ...DEFENSE_SPELLS,
  ...FIELD_SPELLS,
  ...FIELD_ITEMS,
];

export const ITEM_BY_ID: Record<string, EquipmentOrSpell> = Object.fromEntries(
  ALL_CATALOG_ITEMS.map((item) => [item.id, item]),
);

export function getWeapon(id: string | null): WeaponItem | null {
  if (!id) return null;
  const item = ITEM_BY_ID[id];
  return item && item.kind === 'WEAPON' ? item : null;
}

export function getArmor(id: string | null): ArmorItem | null {
  if (!id) return null;
  const item = ITEM_BY_ID[id];
  return item && item.kind === 'ARMOR' ? item : null;
}

export function getAttackSpell(id: string | null): AttackSpell | null {
  if (!id) return null;
  const item = ITEM_BY_ID[id];
  return item && item.kind === 'ATTACK_SPELL' ? item : null;
}

export function getDefenseSpell(id: string | null): DefenseSpell | null {
  if (!id) return null;
  const item = ITEM_BY_ID[id];
  return item && item.kind === 'DEFENSE_SPELL' ? item : null;
}

export function getFieldSpell(id: string): FieldSpell | null {
  const item = ITEM_BY_ID[id];
  return item && item.kind === 'FIELD_SPELL' ? item : null;
}

export function getFieldItem(id: string): FieldItem | null {
  const item = ITEM_BY_ID[id];
  return item && item.kind === 'FIELD_ITEM' ? item : null;
}

export function getEquipmentSpecialBadge(item: EquipmentOrSpell): string | null {
  if (item.kind === 'WEAPON') {
    switch (item.effect) {
      case 'CRIT_BOOST':
        return '会心が出やすい';
      case 'LIFESTEAL':
        return '与ダメでHP回復';
      case 'PIERCE_DF':
        return '防御貫通';
      case 'MAGIC_BLADE':
        return '魔力アップ剣';
      case 'DARK_LORD_SLAYER':
        return '魔王に特効';
      case 'GOLD_STEAL':
        return '攻撃時Gを奪う';
      case 'GAMBLE_STRIKE':
        return '威力0.5〜2.4倍';
      case 'UNDERDOG_POWER':
        return 'ピンチで威力+60%';
      case 'TRIPLE_BREAKER':
        return '貫通+会心+回復';
      case 'DOUBLE_STRIKE':
        return '2回攻撃(+35%)';
      case 'SPECIAL_BOOST':
        return '必殺威力+30%';
      case 'COUNTER_BREAKER':
        return 'カウンター破り';
      case 'FIRST_STRIKE':
        return '先制&初撃+25%';
      case 'EXP_BOOST':
        return '勝利EXP+50%';
      case 'WEALTH_BLADE':
        return '所持金で最大+35%';
      case 'LUCKY_DICE':
        return '25%でダイス+1個';
      case 'WIND_STEP':
        return '30%で歩数+2歩';
      case 'SHOP_DISCOUNT':
        return '店購入10%OFF';
      case 'STOCK_DISCOUNT':
        return '株購入8%OFF';
      case 'DIVIDEND_BOOST':
        return '配当受取+25%';
      case 'FREEZE_STRIKE':
        return '物理+15%/棘半減';
      case 'BERSERK_BLADE':
        return '必殺会心+25%';
      case 'MAOU_DRAGON_BLADE':
        return '魔王:貫通+会心+吸収';
      case 'DRAGON_SLAYER':
        return 'ドラゴン特攻×1.7';
      case 'METAL_SLAYER':
        return 'メタル特攻/必中貫通';
      case 'BOSS_SLAYER':
        return 'ボス・魔王特攻×1.55';
      case 'GIANT_KILLER':
        return '格上特効+40%';
      case 'EXECUTIONER':
        return 'HP45%以下+45%';
      case 'COMBO_STORM':
        return 'ラウンド毎に+18%';
      case 'BARRIER_BREAKER':
        return '防御・バリア貫通';
      case 'MARK_HUNTER':
        return '未マーク火力UP/+150G';
      case 'CURSE_BLADE':
        return '固定+8＆相手-100G';
      default:
        return null;
    }
  }
  if (item.kind === 'ARMOR') {
    switch (item.effect) {
      case 'THORNS':
        return 'とげ反撃';
      case 'MAGIC_GUARD':
        return '呪文に強い';
      case 'EVADE_UP':
        return 'かわしやすい';
      case 'REGEN':
        return '毎ターン回復';
      case 'CURSE_RESIST':
        return 'のろいに強い';
      case 'GOLD_GUARD':
        return '被弾で+60G保険';
      case 'COUNTER_BOOST':
        return '反撃威力+45%';
      case 'DICE_BOOTS':
        return '20%でダイス+1個';
      case 'FEE_GUARD':
        return '買い物料-15%';
      case 'TURN_INCOME':
        return '毎ターン+80G';
      case 'SALARY_CROWN':
        return 'サラリー+15%';
      case 'EXP_ARMOR':
        return '勝利EXP+35%';
      case 'ENDURE_GUARD':
        return '致死HP1耐え';
      case 'SPIKE_SHIELD':
        return '防御強化+棘25%';
      case 'MAOU_DARK_ARMOR':
        return '魔王:被ダメ-18%&HP1耐え';
      default:
        return null;
    }
  }
  if (item.kind === 'ATTACK_SPELL') {
    if (item.effect === 'GRAVITY') return 'HP22%割合追加';
    if (item.effect === 'MONEY_METEOR') return 'お金を使って大威力';
    if (item.effect === 'JUDGEMENT') return 'バリア貫通・防御半減';
    if (item.effect === 'MEDROA') return 'バリア貫通・魔防無視消滅';
    if (item.effect === 'MADANTE') return 'バリア貫通・HP12%追加';
    if (item.lifestealRatio) return `HP吸収${Math.round(item.lifestealRatio * 100)}%`;
    if (item.ignoreBarrier) return 'バリア貫通';
    return null;
  }
  if (item.kind === 'DEFENSE_SPELL') {
    if (item.absorbHealRatio) return `防いだ${Math.round(item.absorbHealRatio * 100)}%回復`;
    if (item.reflectRatio >= 0.45) return `反射${Math.round(item.reflectRatio * 100)}%`;
    return null;
  }
  return null;
}

export const SHOP_ALLOWED_TIER2_WEAPON_IDS = new Set(['w_dainsleif', 'w_necronomicon']);
export const SHOP_ALLOWED_TIER2_ARMOR_IDS = new Set(['a_abyss_coat', 'a_aegis_plate']);

/** お店（武器屋・魔法屋・銀行出張ショップ）で通常購入できる品かどうか */
export function isShopPurchasable(item: EquipmentOrSpell): boolean {
  if (item.kind === 'FIELD_ITEM' || item.kind === 'FIELD_SPELL') return true;
  if (item.kind === 'WEAPON') {
    return item.tier === 1 || SHOP_ALLOWED_TIER2_WEAPON_IDS.has(item.id);
  }
  if (item.kind === 'ARMOR') {
    return item.tier === 1 || SHOP_ALLOWED_TIER2_ARMOR_IDS.has(item.id);
  }
  if (item.kind === 'ATTACK_SPELL' || item.kind === 'DEFENSE_SPELL') {
    return item.tier <= 2;
  }
  return true;
}

export const SHOP_WEAPONS: WeaponItem[] = WEAPONS.filter(isShopPurchasable);
export const SHOP_ARMORS: ArmorItem[] = ARMORS.filter(isShopPurchasable);
export const SHOP_ATTACK_SPELLS: AttackSpell[] = ATTACK_SPELLS.filter(isShopPurchasable);
export const SHOP_DEFENSE_SPELLS: DefenseSpell[] = DEFENSE_SPELLS.filter(isShopPurchasable);
export const RARE_NONSHOP_ITEMS: EquipmentOrSpell[] = [
  ...WEAPONS,
  ...ARMORS,
  ...ATTACK_SPELLS,
  ...DEFENSE_SPELLS,
].filter((item) => !isShopPurchasable(item) && !('exclusive' in item && item.exclusive));

export function getItemRarity(item: EquipmentOrSpell): {
  rarity: ItemRarity;
  label: string;
  badgeClass: string;
  borderClass: string;
} {
  let rarity: ItemRarity = 'N';

  if (
    item.kind === 'WEAPON' ||
    item.kind === 'ARMOR' ||
    item.kind === 'ATTACK_SPELL' ||
    item.kind === 'DEFENSE_SPELL'
  ) {
    if (
      item.price >= 2450 ||
      item.id === 'as_judgement_end' ||
      item.id === 'ds_astral_veil'
    ) {
      rarity = 'UR';
    } else if (item.tier === 3) {
      rarity = 'SSR';
    } else if (
      item.tier === 2 &&
      (item.price >= 1050 ||
        ('effect' in item && Boolean(item.effect) && item.effect !== 'NONE') ||
        ('absorbHealRatio' in item && Boolean(item.absorbHealRatio)) ||
        ('reflectRatio' in item && item.reflectRatio >= 0.45) ||
        ('ignoreBarrier' in item && Boolean(item.ignoreBarrier)))
    ) {
      rarity = 'SR';
    } else if (item.tier === 2 || item.price >= 420) {
      rarity = 'R';
    } else {
      rarity = 'N';
    }
  } else {
    if (item.price >= 550) {
      rarity = 'SR';
    } else if (item.price >= 350) {
      rarity = 'R';
    } else {
      rarity = 'N';
    }
  }

  switch (rarity) {
    case 'UR':
      return {
        rarity,
        label: 'UR',
        badgeClass:
          'bg-gradient-to-r from-rose-500 via-amber-300 to-yellow-400 text-slate-950 border border-white/80 shadow',
        borderClass: 'border-amber-300',
      };
    case 'SSR':
      return {
        rarity,
        label: 'SSR',
        badgeClass: 'bg-amber-400 text-slate-950 border border-amber-200 shadow-sm',
        borderClass: 'border-amber-400/80',
      };
    case 'SR':
      return {
        rarity,
        label: 'SR',
        badgeClass: 'bg-purple-600 text-white border border-purple-300/70',
        borderClass: 'border-purple-400/70',
      };
    case 'R':
      return {
        rarity,
        label: 'R',
        badgeClass: 'bg-sky-600 text-white border border-sky-300/70',
        borderClass: 'border-sky-400/60',
      };
    default:
      return {
        rarity: 'N',
        label: 'N',
        badgeClass: 'bg-slate-600 text-slate-100 border border-slate-400/50',
        borderClass: 'border-slate-600',
      };
  }
}
