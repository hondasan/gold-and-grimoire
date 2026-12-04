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
      default:
        return null;
    }
  }
  if (item.kind === 'ATTACK_SPELL') {
    if (item.effect === 'GRAVITY') return 'HP22%割合追加';
    if (item.effect === 'MONEY_METEOR') return 'お金を使って大威力';
    if (item.effect === 'JUDGEMENT') return 'バリア貫通・防御半減';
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
].filter((item) => !isShopPurchasable(item));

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
