# 归巢之战：72 小时体验迭代

- In scope: preserve automatic attacks, ten safe chicks, old equipment, original hand-painted style, route identities, hidden chests. Acceptance branch only; do not modify public Pages/main.
- Deadline: 2026-12-23 15:57:20 China time, with the original DM delivery. Existing baseline d3e3892. Delivered offline HTML must match the accepted branch; no claim of repeated human play without evidence.

## Opening and growth (first candidate)

- Root cause from the Dec 20 play report: XP rewarded at a high rate and a queued draft opened automatically from the prior card click or next frame whenever state became playable; the same chase could be interrupted repeatedly.
- A single opening field draft is allowed without a carried/dropped egg. Subsequent earned picks are banked; the coop provides a deliberate button and a pick never opens another automatically. First requirement is four XP; early multiplier is reduced without changing late rules. There is no discarded XP or choice. Both modes keep the first return below the hard pressure band, and later pressure can still reach it. Iron Mask and existing advancement branches are unchanged.
- Fixed a separate offline result contradiction: a browser that denies storage still sees the current winning time in its flow row, with the unsaved marker.
- Verify the opening in an actual browser, test no modal before/during egg escape, then permanent pressure-wave relief and distinct flock-based final stage. Next high-value milestone: meaningful finale with a traversable flank that allows winning without defeating the fox king, plus weapon tactical action and team readability. Follow with original map/FX/audio detail, replay alternatives and compact/mobile performance.

## Chapter cues and finale candidate

- HUD labels exploration, blockade, teamwork, final return by the number home. Existing fox king reappears only when nine chicks are actually safe in the coop, near the coop. Its post is fixed and announced, testing a clear entry and flank before drawing the amber bypass. Iron Mask will not start a new attack during the finale. The same ten-safe-chicken victory rule stays authoritative.
- Chromium fixture reached the coop by walking the checked flank with the fox king alive, verified delayed spawn, no early boss, reset, and all nine sampled approach bearings had a feasible post in FARM-MEADOW. This is not yet evidence about uninterrupted full runs or human outcome.
- Next: try real controls over entire runs and at varied seeded bearings; tune the spatial tell and safe gap if audio/UI or existing waves conflict. Give special endings a genuine payoff. Add a single tactical control with touch and automatic chickens, then protect windows of visible squad power against pressure normalization.

### Squad and egg identity follow-up

- Fixed early activation: seven safe chicks plus two deployed, equipped escorts are not nine safe. Bank that egg and the counter reads eight; escorts are kept deployed. The coop now reminds players when an equipped follower is in recall range that they can select 留守 to count it.
- The finale is keyed to the egg ID, survives that egg's drop/re-pick, and closes immediately when it is banked without deleting existing foes. A different egg cannot inherit old cue state. The flank now checks the path from the approach, not just the final segment.
- A deterministic Chromium fixture entered from the approach with a deployed escort and used the actual update/movement loop over 205 frames; it banked chick ten without defeating the fox king. Setup and keyboard intentions were scripted, not a complete player-controlled or human run.

## Optional tactics

- Q or the same single touch button triggers a tactic alongside all automatic attacks. Sword fans a path through pressure, spear moves along a checked line without invulnerability, and hammer gives a visible 0.35s tell and interrupts nearby charged attacks. Guns can spend an existing round to suppress one visible enemy in windup, but cannot deal damage or suppress through terrain. Other actions don't clear the shared cooldown, delete foes, grant immunity, or lock the squad into new commands. The king keeps its moves and cannot be pushed or interrupted by the tactic.
- Chromium offline fixture covers actual key presses and a 320px emulated touch tap, cooldown/key repeat, shop/draft/pause, directional damage and push, terrain-limited spear travel with an egg, hammer windup and interruption, gun reload and ammo accounting, and no network requests. Timing and damage are tuning candidates pending longer real-time run comparisons.

## Pressure follows a trip, not gear

- Banking an egg gives 7–12 seconds without new patrols/roamers (5–10 in hunt); elapsed game time or the next pickup ends it. Existing enemies and their HP are never reset. The HUD distinguishes the temporary lull from safety. Coming back empty-handed or recovering the same dropped egg cannot renew it.
- Searching settles to a calmer budget than carrying; return pressure steps up at pickup and through the chase. The blockade (three banked), late coordination (six banked) and final trip (eight banked) get distinct peaks with troughs after the first two. Road/route differences, hot trails and the existing tactical counter enemy are preserved. Serious new injuries and grabs still reduce subsequent reinforcement pressure.
- XP levels and equipment slots no longer directly multiply fox health or spawn rate. In the rules test, normal mode settles from 39.25 searching to 68.5 carrying after three eggs, then 42/64 on the next. First return stays below hard in both modes. These are controlled director samples, not full-run medians.

## Flock identity and relief

- Arrival names are deterministic by pasture seed and roster position. The chicken keeps its identity on the roster, at hatch/rescue, and on the after-action card even if earlier arrivals are lost. Rescue navigation still uses the existing numbers so a warning and the roster match.
- Real rescues (not simply slowing a carrying fox or damaging it) credit the teammate whose gear actually frees the captive, by either a heavy stagger or a defeat. Both names show in the confirmation; the ally's tally appears in the coop and after-action report. No new commands or combat stat buffs.
- The chick's existing sprite springs briefly on hatch, rescue, or revival; skip that movement in low FX/reduced-motion mode. Labeled loadouts also have four small, cached, differently shaped shoulder marks (rescue, guard, frost, firepower), chosen by the actual equipped gear and not a new job or slot.

## Make the return route a decision

- A level-three woodland trail now changes the attack geometry, not the size or HP of the wave: the first readable scout still blocks one flank, but the last pack covers the opposite approach. The map offer warns before commitment, and the pack retains a fixed point and a full 0.95-second tell. A different bank cools the trail by the existing two levels. Ordinary or lightly used cover routes are unchanged.
- The first genuine ford captain defeat on that egg staggers the existing captain's pack normally and additionally buys 1.5 seconds before unannounced reinforcements. A pack with a warning already showing still arrives as announced; the player gets the break afterward. This is not invulnerability and does not remove foxes, pay twice, or refresh through repeated kills or egg recovery.
- The short route stays the faster recovery option; cover retains first equipment, terrain escape and injured-companion herbs; the ford still lets you bypass the captain and gives its original rewards when the optional fight succeeds.

## A hammer hit should look and sound heavy

- Automatic hammer and the Q shockwave use the current guardian/hammer sprites: raise and lean during the existing wind-up, then sink into a brief held contact pose and recover. This is a presentation-only hold; no simulation pause, gameplay slowdown, animation-lock, hitbox move, or damage-rule change. Q pins the pose to its input direction, not an unrelated automatic attack. The existing ground tell stays visible with low FX or reduced motion, while the new whole-body motion and added camera impulse are suppressed.
- Landed hits use directional fox recoil and the existing short dirt contour. An empty swing still lands, with a softer dirt sound and no new camera kick. The automatic hammer's old burst emoji has been removed rather than layering more visuals over the same hit.
- New hammer sounds use original synthesized, short swept tones plus a filtered, cached grit texture, with distinct wind, soil and contact envelopes. They go through the current sound volume/mute/compressor, need no downloads, and never touch the simulation RNG. Fixture measures the PCM envelope and gain routing plus real Q with reduced motion. That's not a jury of listeners or physical speaker verification.

## Landforms that can be read at a glance

- Replaced the flat bright grass with a quieter olive/sage field. The existing 白石坡 has pale scree, 穿篱径 reads as a darker planted verge, 浅泥湾 has muddy banks and ripple ink, and 断木坪 has dry straw and shavings. The center of the hedge corridor remains clear. There are no new invisible blockers or hinted loot.
- The visible edge of each mud patch now matches the axis-aligned movement test instead of drawing a tilted approximation. Paper map tint echoes the world terrain; route, goal, collision, AI, and chest visibility did not change.
- All these textures are static: four reused landform bitmaps and one shared mud bitmap (about 0.86 MiB total uncompressed pixels). Mud uses one blit per visible patch instead of a per-frame ellipse, outline and series of specks. The new region test exercises both desktop and compact light-mode paths and compares topology and egg coordinates against the prior offline build when given.

## The bird that actually gets away

- A chick released from a living staggered fox or a defeated carrier gets a brief pair of warm open brackets on the bird itself. The existing named rescue message and true helper credit remain. The brackets stay still in light/reduced-motion modes. A light hit, snare, hatch, or assist-up does not show a false rescue confirmation.
- Actual nearby releases get a short, two-part rising call on the existing volume/mute bus. It replaces the old generic heavy-release beep, takes precedence over ordinary same-frame chick chatter, and leaves enemy tells and weapon impacts alone. Single short cooldown, no queued/belated call after mute, no network, no simulation RNG.
- Offline browser scenarios use real grab, stagger and kill behavior; test voice spacing, cooldown, hidden distance, muted playback and gain. The waveform is verified synthetically, not by listeners on target devices.

## The shortcut stops being the same run every time

- On the first eligible midgame shortcut (3–5 already safely home), two existing lead foxes may cover a fixed section of the direct return. No extra spawn, HP or XP. An open side route is checked before the regular warning commits, with two pale turns drawn on the ground. Players can skirt the post or force their way through; guards actively rejoin pursuit when approached or after the short hold.
- This happens once per game, only after a real lead fox spawns, and not when injured below 42% HP. If the farm cannot support both paths or the original point has to redirect, the normal wave rules apply. The other two routes, egg dropping/recovery, already-live foxes and the finale stay unchanged.
- Browser check uses production director ticks and an offline seed sample. A sample passing geometric checks proves navigability, not that players notice the ground cues or find the combat rewarding.

## Late companions can buy a real opening

- After six deliveries or six safe chicks (and before the final egg), a genuine combo between two active chicks can stop at most two other ordinary foxes from that same nearby pack for about a second. Either real control followed by a hit from a different equipped bird, or the existing gravity-and-grenade relay, is required. The rotary still has its old specialized damage bonus. No solo proc, no extra shot or damage, no fox removed, no abduction or elite interrupted, and no bonus behind a solid obstacle. At most once per egg; no proc while the egg is dropped or on the final run.
- The surrounding squad already has to be within range and moving. This gives the player time to get past, not a global slowdown or a protection buff. An active urgent warning takes precedence over the short confirmation; the coop hints at using two separate kits and the debrief counts openings that really occurred.
- Exact offline test equips frost/rotary on different chicks and checks real gear damage, scope, no early/solo/late-final/dropped/blocked proc, no delayed notification and original team tally. Existing gravity/gear/escort runs remain separate acceptance coverage.

### Late escort readiness in the coop
- The equipment roster now distinguishes a nearby two-bird control/fire pairing from equipment concentrated on one bird, an unavailable teammate, and a wounded bird that could use care. No notifications or new stats in the field. The hint defers to the original roster guidance outside the late build-up, particularly near the final bank.
- Four fixed-seed accelerated pilots, each replayed with three policies, all reached ten safe with a live Fox King. The baseline kit without replacement had no returns carrying both active birds close on trips 7–9; checking the real roster and issuing replacements produced 9–15 seconds of close-pair time across those trips per run. A short hold for stragglers did not reliably improve that. Across the eight replacement/hold runs, a genuine same-pack stop occurred on trips 7–9 in only two runs, both on the same seed. This is evidence to help players manage real escort casualties, not a claim that the combo is frequent or that human balance is settled.

### 战场归巢簿
- 顶栏用十枚印记区分三个护送阶段和最后一趟。这里只数真正已在鸡棚安顿的小鸡；派一只小鸡出战，进度会暂退一格，等它留守再计入。
- 移除战场上的击败数和旧危险等级胶囊，保留结算击败数、有效动态压力、地图、预警和战技。地图旁只说当前阶段与下一步，不再重复顶栏数字。

### 同图练习与随机开新局分开
- 结算保留两条路：重走这张牧场保留种子；换张牧场清空种子，下次开局随机。之前从指定种子或今日地图进入的玩家点“再来一局”也会重复原图，和同图按钮没有实质区别。
- 两条路都回到出发界面，允许换武器；保留当前难度，不挪动旧纪录，不增加永久数值。失败后也可以用同图调整路线、装备或出发选择。

- Gun tactical action now shows 装填中 when an empty magazine prevents covering fire; the gun and tactic still share the same original reload clock. Its own cooldown retains priority.

- First expedition has a short start prompt, a start button above optional settings and contextual choose / approach / bank / equip steps in the existing map status. No tutorial overlay, forced route, or change to combat, payouts or pointer controls.

- The two opening fox silhouettes join the existing menu-only idle raster queue; quick starts still draw lazily and idle work stops as soon as play begins. This moves two first-use allocations off the combat frame when the start screen has had time to warm up. It does not establish end-device FPS.

- Preserve the Lv.5 melee/firearm decision when several levels were earned together while carrying an egg. The fork uses the level of the card being claimed, not the highest level already earned. No extra card or XP was added.

- A clean first egg return now completes the first player level when fox combat has not already earned it. The reward only fills the missing XP for Lv.2, banks one optional coop choice, never opens a field popup, and does not apply to egg drops, empty returns, repeats, or combat-earned Lv.2.

- Hatchings play two light chick peeps over the first notes of a home motif. The tenth safe arrival completes the motif with a short cadence instead of the old isolated beep. Empty returns and manual roster actions do not play the hatch sound. The existing master volume and mute still apply, and a restart cancels the outgoing cue.

### 长枪回程读图

- 普通投枪暖金去、薄荷青回，尾迹只落在已经飞过的方向；折返处从零开始。日枪路线保留真实多枪进阶，枪头更宽、尾锋更长。不增加光晕、粒子、镜头抖动或贴图。
- 不改变命中、穿透、冷却或折返轨迹。离线像素测试校验普通投枪、真实日枪升级、去回方向及刚折返无假尾迹；牵线回枪、定时负载和渲染回归通过。尚未因此判定真人战场中更易读。

### 带着小队也能遇到最后突围

一轮离线键盘自动试玩在第十颗蛋归巢时鸡棚只有八只，另两只正随队。因为旧终章只数鸡棚，带队回家反而没遇到封门。本轮让靠近守卫、健康且未被叼走的出战小鸡也参与判定；离得远、倒地或被抓的不算。警报已响起就不因临时掉队而消失，带蛋成功通过后不再重复整场封门。胜利仍要十只真正进棚，配装鸡仍需按原方式选择「留守」，不要求打倒狐王。

离线回归覆盖近处双鸡、单鸡、掉队、被叼走、倒地、同一颗蛋掉落再拾、成功归巢与狐王存活。全程输入试跑与真人难度反馈分开记录。

### 枪声有区别，不再是换音高的同一声

左轮是快而干的脆响，步枪带中段短回落，霰弹是较低、较长的闷响；手铳确实打断、留影枪打出错角、主动掩护各有专用音色。只在实际有效的一次开火播一次，不按敌人或弹丸叠加，不改弹药、射击速度、伤害或换弹提示。六种枪声共用一份程序生成的短噪声，完全离线。合成波形和开火逻辑已校验，声音听感与实体扬声器仍需实际试听。

### 近径列阵不再被直跑自动取消

直线走回鸡棚时，旧列阵可能在完整预警结束前进入禁止刷怪的距离，导致狐狸根本没能站上拦截点。现在先按当前移速为完整预警和既有的安全刷怪距离留出足够空间，再找同样可步行通过的侧线。仍只在中段第一次可用近径触发，不加狐狸、不增加伤害；如果地形没有合适的主线和侧线，仍使用普通伏击。

### 枪械的轮廓与开火动作

左轮有短枪身和弹巢，步枪较长，霰弹枪枪管更厚。真正消耗一轮弹药时，枪身朝开火方向短促回摆，霰弹幅度更大；留影从远处开火时守卫手上的枪不做假后坐。只改绘制，不推人、不震屏、不改冷却或换弹；减弱动态与流畅模式不播回摆。

### 林隙掩体能救小队，而不只救守卫

护航鸡贴着守卫一起绕进掩体时，真正追着小鸡的侧袭狐也能算进原有的「甩开两只追兵」。需要守卫也在掩体里或处于同一遮挡后方，小鸡不能隔着障碍、掉队或被叼走。仍只给每颗蛋一次两秒援军空档；不消除老狐狸，也不改变已经亮出的位置预警或单只狐狸原有的视野行为。

### 鸡棚边终于看得到这一局救回的小鸡

留守和孵化的小鸡分散在院子前面和两侧，会小步挪动、低头啄地，不再叠成一只。每只在同一地点安顿，进出战可重新占位；流畅和减弱动态模式只保留静态站位。庭院活动只影响绘制，随队、救援、目标判定、留守计数和小鸡生命不变。

- 鸡棚院子铺了浅沙踏痕和草边，位置对应小鸡安顿的场地，不改变安全区圆线。手绘地坪只有一个缓存图块，远离鸡棚时不绘制，流畅模式也不添动态物件。

### 最后一趟直跑也会经过封门

以前第十颗蛋的预警播完时，直跑的守卫可能已贴到出生点，狐王不能刷出，封门因此落空。现在按守卫当前移速和完整预警时长选站位，脚印仍指向经地图碰撞检查的侧线。狐狸已满或地形容不下时，先用普通归巢提示，不硬刷、不删追兵；预警后才没有位置时撤掉脚印。胜利不要求击败狐王。

同一离线夹具用真实浏览器键盘事件直跑。旧版在每秒 250、285、320 的三个受控情景只预警不出王；新版三组均在完整预警后出王，仍可以带蛋回棚、让狐王活着。测试另覆盖地形阻塞、敌人上限和预警后到达上限。这是终章片段，并非三场完整真人试玩。

### 短屏横握也能直接开始

窄矮触屏横放时，开始按钮过去在滚动区域下方，第一眼容易误以为需要先设置种子或难度。现在压紧标题和武器卡，但保留三种武器说明以及 44 像素高的开始按钮。种子、难度和手册仍可向下滚动找到。只改触屏横向开场，不改变竖屏、战场或操作。

浏览器模拟在 480×280、568×320、640×360、844×390 下检查了首次打开能否直接点开始，以及武器、今日地图、难度、手册和游戏内暂停。另复查 320×568 和 1280×720；不是实体设备测试。

### 首次背蛋失败后的重试

- 如果第一颗蛋还未送回、在背蛋时被狐群贴身打倒，结算先提示往鸡棚撤，被堵住再用战术技。提示放在战绩前，避免横屏把建议挤到首屏外。被冲锋、扑击、铁面封路等击倒，有掉蛋或有小鸡走失时仍保留相应建议；不改战斗数值。
- 离线浏览器从开局按键或模拟触控取蛋，再停止走位自然失败并同图重开。不直接写入生命、位置、路线进度或结算状态；推进正常 60Hz 逻辑帧，不是人类试玩或真机性能测试。测试检查建议首屏可见，失败不记为通关，保留同一难度和种子，下一局重新从一只小鸡开始。

### 矮横屏鸡棚整备

- 在 480×280、568×320 和 640×360 模拟触屏，原装备页先堆放队伍，再显示整备，首件装备藏在下方。矮横屏里改为左边留守和出战、右边当前小鸡与首件装备，买入和出战在第一次打开鸡棚时都可见。保持原画风、三件首装、价格和队伍规则；其余设备的排版不动。
- 离线 Chromium 用实际点击／模拟触控检查六种窗口，验证无横向溢出，购买直接装上、出战，仍可查看三个装备品级并返回牧场。

### 鸡棚协防提示不再把引力装误当成通用控制

引力核心聚怪并不留下普通攻击可接的破绽。鸡棚只把分装在不同小鸡上的「引力核心＋爆裂榴弹」标为这套协防就位；引力核心配普通火力，或两件都在一只鸡身上，给出换装建议。冰霜、脉冲、牵索弩和护甲配火力的已有提示保持不变。这里只改鸡棚提示，不增加伤害、射击或协防触发机会。

### 窄屏终局绕行提示
- 五个种子的固定摄像机取样中，568×320 在狐狸王预警结束时只有 23/159 个可规划的进场方向能看到任一琥珀脚印；480×280 是 4/159。仅是镜头几何测试，不代表玩家发现率。
- 最后一颗蛋仍在身上、路线已出现但所有地面脚印还在画外时，角色前方用两枚小琥珀箭纹提示有效入口的大致方位。进入镜头后由地面脚印接手。不会改动地形、狐狸攻击、路线规划、回巢要求或距离；没有在小地图上加常驻标记。
- 用三个模拟触屏尺寸检查方向、可见范围、消失条件，以及丢蛋或换蛋不显示额外箭纹。

### 鸡棚保留武器分岔
- 低血量或有小鸡仍待救时，返棚主动打开的等级岔路仍展示冷兵器专精与转枪；第三张依旧按状态优先补血或移动。不会在背蛋时弹窗，也不移动其他成长档位。
- 回归分别构造了低血量桌面与待救小鸡触控两种有多级暂存的情况，检查 Lv.5 分岔、第三张救急卡、刷新、选枪和逐项领取。

### 重开与静音不漏上一段音效
- 已排队、尚未开始的组合音、升级音和警报音不会留到新一局，也不会在快速静音再开启后突然响起。试听事件、混音和已经播放的正常音色不变。
- 保留正常的完整三音和重开后新触发的声音；用实际重开及静音按钮回归，不以浏览器定时器测试代替真机听感。

### Late coop readiness on small screens

- Observed on the exact prior release at 480×280, 568×320 and 844×390: the late support/firepower plan was below the initial scroll viewport when six chicks were home and one equipped escort remained. Buying replacement Frost also requires the Control category, not the default Firepower category. Missing-role copy now names the matching shop category and a real existing item, and the late plan is shown above both columns rather than after the roster. Early starter layout remains unchanged. No purchases, deployment, durability, attack or pressure rules were altered.
- The layout fixture opens a seeded late coop, checks the visible plan, then manually buys, equips and deploys separate Frost and Rotary birds with exact real cost. This is a synthetic shop test; the earlier true-clock play test independently delivered ten with a genuine late group stop.

### Opening route atlas variety

- Measured actual terrain/egg geometry over 120 seeded farms. The opening middle-route egg appeared beside the hedge on just 16 maps versus 104 at the mud bank, although the atlas selected the hedge for 61. Across six later middle-egg refills per seed, both biomes were already used substantially. The stronger atlas weighting is therefore restricted to opening boards where the hedge is selected and a viable egg has real nearby cover; no distance band, spacing, payout, combat pattern, replacement rule or route geometry changed.
- Tested 120 opening boards and 720 middle-route replacements with existing terrain path checks: the opening allocation became 60 hedge / 60 mud; all 840 middle eggs had nearby cover, reachable paths, and retained near-middle-risk order and at least 800 clearance from other eggs. Individual opening seed objective placements can differ relative to the previous build, but same-build generation remains deterministic. This is layout evidence, not proof of player preference.

### Short landscape battle cues

- Actual viewport capture during first carry at 568×320 showed the arrival/ambush warning visually sitting over the tactical skill button. A same-rule browser fixture covered first pickup and live iron-mask warning at 480×280, 568×320, 640×360, 844×390, 844×460 and portrait 390×844. Previous short layouts intersected skill/sound or minimap controls.
- Short landscape now has a left information rail; warnings remain prioritized by the existing game rules. At 300px high or below, the tactic and audio control sit adjacent on the right bottom edge, leaving the full map available. No copy, draw/physics, cooldown or input logic changed. Tested pairwise visible bounds and actual tap invoking the skill after the live lane cue. Screenshots confirmed both warnings and controls can be read, with no claim of native handset ergonomics.

### Replay comparison includes a real unbranched clear

- Found that the per-seed record store already saved the unbranched build, while the expanded comparison omitted it even immediately after that build won. New comparison shows the saved unbranched row or current unbranched result (including explicitly unsaved time) when applicable; it does not add an empty row to normal completed branches. Same-map recommendation logic, stored keys, write limits, victory, stats and all build choices stay unchanged.
- Browser fixture verifies unbranched win, later cold clear on the same map, and an explicitly blocked faster unbranched save; original saved time stays visible, no fabricated record, current row marked. Same and different map/difficulty comparisons remain independent as in previous tests.

### Banked firearm specialization milestones
The existing Lv.8/11/14 firearm refit gates previously read current player level,
not the level represented by the queued coop choice. Earning two or three levels
between returns could therefore skip the intended refit offer. An explicit coop
claim now uses the individual earned level, and a scheduled refit may coexist
with the existing health/rescue options even when the party is distressed.
Field drafts and ordinary non-explicit emergency choices retain the prior rule.
This changes offer timing only, not XP, weapon strength, equipment, or squad size.

### Banked cold specialization milestones
The same earned-level issue could skip the Lv.8/11/14 cold techniques when
several upgrades are banked before the coop. Explicit coop claims now use the
particular earned level and preserve it on a technique-hand reroll. An urgent
coop hand can offer its weapon-specific technique beside the available healing
and/or rescue choice, rather than making distress suppress the entire gate.
Ordinary non-explicit triage, healthy technique hands, the existing cauldron
priority and the weapon mechanics/stats remain unchanged.

### Cohesive in-field HUD glyphs
The weapon/coin/level/cauldron and mute/build/pause indicators now use compact
inline drawn glyphs in the farmhouse's warm ink palette instead of varying OS
emoji. Weapon images switch with the actual gun conversion without replacing
the DOM node, the sound control keeps its accessible pressed state, and
compact-layout weapon visibility remains unchanged. No additional gameplay
control, asset download, effect, or balance rule is introduced.

### Let the existing automatic raster fallback trim decorative effects too
The sustained frame-time observer previously lowered pixel density, while
some decorative burst calls still used the normal amount. Its existing
automatic raster state now selects the same lightweight debris recipe and
particle cap used by the visual-quality setting; current overload can also
trim decorative spokes on effects already in flight. Warning arcs and the
hatching burst are not reduced, contact silhouettes and lifetimes remain, and
normal rendering, saved preference, random gameplay, collision/attack logic and
the difficulty controller are unchanged. This is a bounded rendering-work
reduction, not a claim of guaranteed frame rate on any physical device.

### Early defeat report fits a short landscape screen

A real first-egg defeat on 568×320 showed retry controls and the immediate
coaching, but required scrolling to see the remaining route/rescue statistics
and the chosen pasture seed. The short landscape debrief now reduces only
the illustration and vertical margins, retaining 44px retry targets and
scrolling for a long roster/build report. The loss-to-retry fixture checks
the complete short first-trip report and both controls in the first screen,
with the seed, challenge mode, saved records and accessible title unchanged.

### Let the player see what a repeated shortcut actually cost

An open-loop hammer/armor pilot on five fixed map seeds compared the nearest
egg, fixed short/short/woodland rotation, and a health/trail-aware strategy.
Nearest and adaptive each completed 5/5, but the nearest strategy took 32
capture incidents versus 17 for adaptive (125 vs 159.4 mean simulated
seconds; fixed rotation finished 4/5). This is a controlled strategy comparison,
not a human difficulty or balance rating. Shortcuts can be faster but were
not uniformly safer; avoid artificially forcing a route rotation.
Capture incidents from the game's real capture transition now retain the
pursuing fox's original route (including pursuing foxes left after banking);
unassigned roaming foxes count as field. When the shortcut trail is hot and
the woodland offer is fresh, the coop tip names the actual capture cost this
run; the final report shows nonzero counts by origin. This is feedback only:
the original movement, HP, attack/ambush rules, rewards, safe count and route
choice are unchanged. Tested actual capture, rescue, later-route attribution,
no double count from an already-held chick, HUD visibility and reset.

### Show the real cost of escort losses
A terminal capture now shows the stable chick name even when it carried no equipment. The end-of-run recovery line lists the actual number of permanently lost birds when nonzero, independently of equipment loss or the number safely returned; being downed or currently carried does not count as permanently lost. This is a presentation-only change.

### Anchor rifle: honest feedback for every real alternate-origin hit
A successful ordinary anchor shot previously produced a "wrong-angle" cue while the debrief counted only targets obscured from the player. A complete keyboard hunt run had two genuine anchor hits but displayed zero wrong-angle hits, making the signature ability look unused. The floating cue now distinguishes an open hit from a hit that bypasses cover, and the debrief reports total anchor contacts and the subset bypassing cover. No projectile, reload, range, terrain or damage calculation changes.

### Distinguish a valuable ford return from general pack kills
A real late ford return awarded the unique route flag, yet the settlement only reported the general pack-break tally. An earlier ford run that received no reward also displayed a general pack-break tally from other trips. Track only the actual bonus gold paid at the successful return, report whether the flag was earned, and label the global pack-break tally accurately. Existing payout, unlock rules, and fox behavior are unchanged.

### Painterly terrain without changing collision geometry
The grass formerly repeated a small V-shaped mark on an otherwise flat surface. Bake subtle watercolor washes, paper flecks and varied grass blades into the existing 96-unit tile (same cached strip width/pixel budget). Paint the fallen logs with bark grain and cut rings in one cached image per physical obstacle, retaining its original segment/radius and visible capsule; enrich the wet soil with cool pools and sparse reeds inside the existing slowdown ellipse. The art has private deterministic ink generation, no gameplay random draws, no new particles or animation work, and no changes to terrain arrangement, collision or movement. A fixed map comparison confirms identical geometry, bounded extra log cache and one draw per visible log.

### An original two-mood pasture score
Two 24-second original generated loops are synchronized: a soft wooden pluck theme and sparse bird/breeze accents while exploring, a subdued low ostinato while carrying or recovering an egg. Both tracks share the home motif's tonal palette. Real pickup/drop and bank state selects the mix with a smooth crossfade, rather than playing a louder alarm over fox tells. The music can be disabled separately in pause; the master mute and volume apply to both music and existing effects. Pause/shop/drafts preserve the playhead, hidden pages and results stop the bed, and a fresh run resets it. Bundled MP3s decode asynchronously once, with no external network or live note-generation load, and failures leave the game playable silently. All music is generated by scripts/make-pasture-score.py; no third-party samples.

### Horizontal replay goals: the pasture scrapbook
The existing skill guide now contains 12 local-only stamps: first homecoming, no permanent bird loss, hunt completion, all three routes in one successful run, a genuine paid ford reward, a freed bird safely in the coop, and six named branch completions. Earned only after ten birds are safe; a rescue followed by permanent loss does not qualify. No permanent combat stats, new reward currency or gear access gates. The result shows newly earned stamps only, the guide retains progress, blocked browser storage is explicitly disclosed, and old records are untouched. No per-frame work.

### Footfalls instead of floating sprites
The guardian, both chicken bodies and all three fox silhouettes have two original hand-drawn alternate leg/boot/paw outlines based on the existing vector art, with identical faces and canvas extents. Visible displacement selects the two footfalls; an idle, teleport, missing frame, hit reaction, charge, stun, hammer windup or light/reduced-motion setting uses the original pose. Chicks face their actual horizontal travel instead of always running toward screen-right. This adds no per-frame draw layer, gameplay random calls, collider or combat change; art buffers are cached independently of actor count. The render-only WeakMap is never used by the simulation.

### Closer desktop camera, unchanged roaming spawn viewport
On wide non-touch screens (at least 1150×650), the existing scene is viewed at 1.18× instead of 1×. Actors, terrain and warning shapes scale together; pause offers the original wide view and remembers the choice. Touch and narrow layouts keep their original zoom. A separately followed legacy camera center/zoom is used only for random edge spawn placement, so changing the visual frame does not shrink enemy spawn distance or move a deterministic encounter. View-dependent cues still use the actual rendered camera.

### Sword follow-through and spear release
The guardian's sword now follows the actual attack aim through a short alternating cut, with a compact intercept and wider Q sweep; the thrown spear leaves the held-weapon silhouette while the real projectile is out, returning when that flight finishes. Q thrust has its own extension even during a throw. Only an actual successful attack or tactic stamps the visual pose; failed searches, blocked thrusts, paused/old poses and gun conversions cannot animate a false attack. Existing light/reduced-motion settings retain the original pose. The same cached body and weapon draws, original collision, damage, aim, timers and automatic combat remain intact.


### Midgame refit guidance
Actual browser-controlled hunt runs with a frost/rotary pair exposed the trade-off: an unarmored first-rank pair contributed dozens of legitimate relays, but both original birds were permanently lost; refitting the pair with armor, training level two and upgraded primary gear at their existing prices preserved both and triggered genuine defensive relays. In the coop only, on trips 3–5, use a short contextual tip for a nearby equipped bird that already contributed in combat, with actual affordable care, armor, training or upgrade options. No new command, rewards, stats, free heal, forced purchase, or changes to the late squad coordination advice.


### Desktop adaptive filtering
A repeated same-seed 18-fox landmark fixture isolated high versus medium Canvas image filtering while leaving the current art, camera, raster and simulation unchanged. Medium produced fewer late browser display intervals. On desktop, sustained missed visible frames now lower only the filtering quality after two half-second windows; six smooth windows restore high. Manual light mode and touch retain their existing medium filter; the saved preference, world/camera geometry, raster density at DPR 1 and all fight logic are untouched. The benchmark is a hosted-browser stress sample, not physical-device FPS.
