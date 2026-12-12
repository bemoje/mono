/**
 * The status page's own text (./statusPage.ts puts it together): its styles, its Vue templates, the functions that
 * need no document (which a test runs in a vm context, where they hand themselves out as `globalThis.statusLogic`),
 * and the Vue app. Plain browser code kept as text: no template literal and no `${` inside, since each stands in
 * `String.raw`. Vuetify gives the frame, the chips of the categories and the dialog; the rows, the tabs and the buttons are the
 * page's own, at the heights of a desktop tool (28px rows).
 * Declares only.
 */

export const PAGE_STYLE = String.raw`
:root{color-scheme:light dark;--bg:#F6F6F3;--card:#FFFFFF;--head:#FAFAF8;--line:#D5D8DD;--line2:#E9EBEE;--ink:#1B1D21;--muted:#5A606A;--accent:#1F4E9E;--on-accent:#FFFFFF;--tab:#ECEDEA;--sel:#F1F5FC;--field:#FFFFFF;--field-line:#C9CCD2;--code:#F0F1F3;--run:#9A5B00;--done:#1E6B3F;--attn:#B03A0E;--mark:#FFE9A8;--font:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;--mono:"JetBrains Mono",ui-monospace,Consolas,monospace}
@media (prefers-color-scheme:dark){:root{--bg:#16181C;--card:#1F2227;--head:#242830;--line:#3A3F48;--line2:#2D3139;--ink:#E6E8EB;--muted:#A3A9B3;--accent:#7FA8EE;--on-accent:#101216;--tab:#252930;--sel:#232B3A;--field:#1B1E23;--field-line:#4A505A;--code:#2A2E36;--run:#F0B261;--done:#7FCB9F;--attn:#F59A6B;--mark:#5A4A12}}
html{font-size:13px}
body{margin:0;background:var(--bg)}
.v-application,.boot{background:var(--bg)!important;color:var(--ink)!important;font:13px/1.4 var(--font)!important}
.boot{padding:16px;max-width:900px}
#page *{box-sizing:border-box}
#page button,#page input,.dlg button,.dlg input{font:inherit;color:inherit}
#page a,.dlg a{color:var(--accent);text-decoration:none}#page a:hover,.dlg a:hover{text-decoration:underline}
#page :focus-visible,.dlg :focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.mono,#page code,.dlg code{font-family:var(--mono);font-size:12px}
#page code,.dlg code{background:var(--code);padding:0 3px;border-radius:3px;color:inherit}
.dim{color:var(--muted)}
#page{max-width:1700px;width:100%;margin:0 auto;padding:10px 16px 40px;display:flex;flex-direction:column;gap:8px}
#top{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center}
#top h1{margin:0;font-size:15px;font-weight:600;line-height:1.4}
#made{color:var(--muted);font-size:12px}#made.stale{color:var(--attn)}
#q,.dh input{flex:1 1 260px;min-width:0;height:30px;padding:0 9px;border:1px solid var(--field-line);border-radius:4px;background:var(--field)}
.seg{display:flex}.seg button{height:30px;padding:0 11px;border:1px solid var(--field-line);background:var(--field);cursor:pointer;margin-left:-1px;color:var(--muted)}
.seg button:first-child{border-radius:4px 0 0 4px;margin-left:0}.seg button:last-child{border-radius:0 4px 4px 0}
.seg button[aria-pressed=true]{background:var(--tab);color:var(--ink);font-weight:600}
#tabs{display:flex;flex-wrap:wrap;gap:2px;border-bottom:1px solid var(--field-line)}
#tabs button{height:32px;padding:0 12px;border:1px solid transparent;border-bottom:0;border-radius:4px 4px 0 0;background:none;cursor:pointer;display:flex;gap:6px;align-items:center;color:var(--muted)}
#tabs button[aria-selected=true]{background:var(--card);border-color:var(--field-line);color:var(--ink);font-weight:600;margin-bottom:-1px}
#tabs .n{font-size:11px;background:var(--tab);border-radius:8px;padding:0 6px;color:var(--ink);font-weight:500}
#tabs .n.you{background:var(--attn);color:#fff}
#noise{display:flex}
#cats{padding:0}#cats .v-chip{color:var(--muted);border-color:var(--field-line);font-size:12px;opacity:1}
#cats .v-chip.chosen{background:var(--tab);color:var(--ink);font-weight:600;border-color:var(--muted)}
#cats .cn{margin-left:6px;font-size:11px;font-weight:400}
#noise .cat{height:26px;padding:0 10px;border:1px solid var(--field-line);border-radius:13px;background:var(--field);color:var(--muted);cursor:pointer;display:flex;gap:6px;align-items:center}
#noise .cat[aria-pressed=true]{background:var(--tab);color:var(--ink);font-weight:600;border-color:var(--muted)}
#list{background:var(--card);border:1px solid var(--line);border-radius:4px;overflow:hidden}
.cols,.line{display:grid;grid-template-columns:var(--cols);column-gap:12px;padding:0 12px 0 6px}
.cols{height:26px;align-items:center;background:var(--head);border-bottom:1px solid var(--line);color:var(--muted);font-size:11.5px}
.group{line-height:24px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 12px 0 34px;font-size:11.5px;font-weight:600;color:var(--muted);background:var(--head);border-bottom:1px solid var(--line2)}
.group span{font-weight:400}.group .gn{margin-left:6px}.group button.s{margin-left:8px;font-weight:400}
.row{border-bottom:1px solid var(--line2)}
.line{min-height:28px;align-items:start;line-height:18px;padding-top:5px;padding-bottom:4px;cursor:pointer}
.line .st{height:18px}
.line>*{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.line:hover,.row.open>.line{background:var(--sel)}
.row.flash>.line{animation:mark .6s ease-out}
@keyframes mark{from{background:var(--mark)}}
@media (prefers-reduced-motion:reduce){.row.flash>.line,.age,.livenum{animation:none!important}}
.chev{color:var(--muted);font-size:10px;text-align:center}
.row.open>.line>.chev,.chev.down{transform:rotate(90deg);display:inline-block}
.r{text-align:right}.line>.r,.cols>.r{color:var(--muted)}
.row.open>.line>.t{white-space:normal;overflow:visible;max-width:900px}
.t .full p{margin:0 0 6px}.t .full ul,.t .full ol{margin:0 0 6px;padding-left:18px}.t .full pre{white-space:pre-wrap;background:var(--code);padding:6px 8px;border-radius:4px}
.t .full h1,.t .full h2,.t .full h3,.t .full h4{font-size:13px;margin:6px 0 4px}
.new{font-size:11px;font-weight:600;color:var(--on-accent);background:var(--done);border-radius:3px;padding:0 4px;margin-right:4px}
.age,.livenum{display:inline-block;border-radius:3px;font-variant-numeric:tabular-nums}
#list.live .age,#list.live .livenum,.dlg .livenum{animation:mark 2s ease-out}
.livenum{font-weight:600}
.st{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:500}
.st::before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor;flex:none}
.st-open{color:var(--ink)}.st-run{color:var(--run)}.st-attn{color:var(--attn)}.st-done{color:var(--done)}.st-idle{color:var(--muted)}
.st-done::before,.st-idle::before{background:none;border:1.5px solid currentColor}
.hit{padding:0 12px 3px 34px;font-size:12px;color:var(--muted);min-height:20px}
.hit mark,.dlg mark{background:var(--mark);color:inherit}
.body{padding:6px 16px 12px 34px;display:flex;flex-direction:column;gap:2px;border-top:1px solid var(--line2)}
.body>*{max-width:1100px}
.body>.side{max-width:none;display:grid;grid-template-columns:minmax(0,520px) minmax(0,480px) minmax(0,560px);column-gap:40px;align-items:start}
@media (max-width:1560px){.body>.side{grid-template-columns:minmax(0,1fr)}}
.f,.opt{display:grid;grid-template-columns:130px minmax(0,1fr);column-gap:12px;align-items:baseline;min-height:22px;overflow-wrap:anywhere}
.side .narrow .f{grid-template-columns:72px minmax(0,1fr)}
.side .narrow .f>span:last-child{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.f>:first-child{color:var(--muted)}
.f.sum{cursor:pointer;border-radius:3px;margin-top:4px}.f.sum:hover{background:var(--sel)}
.f.sum b{font-weight:600;color:var(--ink)}.f.sum .chev{margin-right:5px}
.label{font-size:11.5px;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.05em;margin-top:8px}
.opt{align-items:center;min-height:30px}
button.b{height:26px;padding:0 9px;border:1px solid var(--accent);border-radius:4px;background:var(--card);color:var(--accent)!important;cursor:pointer;justify-self:start;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
button.b.pick{background:var(--accent);color:var(--on-accent)!important}
button.s{height:20px;padding:0 6px;border:1px solid var(--field-line);border-radius:3px;background:var(--card);color:var(--accent)!important;cursor:pointer;font-size:11.5px}
button.link{border:0;background:none;padding:0;color:var(--accent)!important;cursor:pointer;text-align:left}button.link:hover{text-decoration:underline}
.plus{color:var(--done)}.minus{color:var(--attn)}
.empty{padding:14px 34px;color:var(--muted)}
.dlg{background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:6px;height:85vh;display:flex;flex-direction:column;overflow:hidden;font:13px/1.4 var(--font)}
.dh{display:flex;gap:12px;align-items:center;min-height:46px;padding:0 14px;border-bottom:1px solid var(--line);background:var(--head)}
.dh b{font-size:14px;white-space:nowrap}
.dh .dim{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:0 1 auto}
.db{padding:8px 14px 16px;overflow:auto;flex:1 1 auto}
.fgroup{font-size:11.5px;font-weight:600;color:var(--muted);padding:10px 0 2px}.fgroup span{font-weight:400}
.fl{display:grid;grid-template-columns:70px minmax(0,1fr) 90px 120px 80px;column-gap:12px;min-height:24px;align-items:center;border-bottom:1px solid var(--line2)}
.fl>*{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.paper{max-width:900px;font-size:13.5px;line-height:1.5;overflow-wrap:anywhere}
.paper h1,.paper h2,.paper h3,.paper h4{margin:12px 0 6px;line-height:1.25}.paper h1{font-size:17px}.paper h2{font-size:15px}.paper h3,.paper h4{font-size:13.5px}
.paper p,.paper ul,.paper ol{margin:6px 0}.paper ul,.paper ol{padding-left:22px}
.paper pre{background:var(--code);padding:8px 10px;border-radius:4px;overflow-x:auto;font-family:var(--mono);font-size:12px;white-space:pre-wrap}
.paper pre code{background:none;padding:0}
.paper table{border-collapse:collapse}.paper th,.paper td{border:1px solid var(--line);padding:3px 8px;text-align:left}
.paper blockquote{margin:6px 0;padding-left:10px;border-left:3px solid var(--line)}
.pbar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:8px}
`

export const PAGE_TEMPLATES = String.raw`
<script type="text/x-template" id="tpl-sv"><template v-for="(x, i) in (v || [])" :key="i"><span v-if="x.text !== undefined">{{ x.text }}</span><span v-else-if="x.dim !== undefined" class="dim">{{ x.dim }}</span><span v-else-if="x.html !== undefined" v-html="x.html" @click="api.refClick($event)"></span><span v-else-if="x.time !== undefined">{{ api.time(x) }}<span v-if="!x.as" class="dim">, {{ api.age(x.time) }} ago</span></span><a v-else-if="x.commit !== undefined && api.hasRepo()" :href="api.commitUrl(x.commit)" target="_blank" rel="noopener" class="mono" @click.stop>{{ x.commit.slice(0, 8) }}</a><code v-else-if="x.commit !== undefined">{{ x.commit.slice(0, 8) }}</code><a v-else-if="x.file !== undefined" :href="api.fileUrl(x.file)" :title="x.file + ': opens in VS Code'" @click.stop>{{ x.label || x.file }}</a><span v-else-if="x.folder !== undefined"><span class="mono">{{ x.folder }}</span> <button type="button" class="s" @click.stop="api.copy(x.folder, $event)">Copy path</button></span><a v-else-if="x.ref !== undefined" href="#" @click.prevent.stop="api.jump(x.ref)">{{ x.label || x.ref }}</a><span v-else-if="x.code !== undefined" class="mono dim">{{ x.code }}</span><span v-else-if="x.state !== undefined" class="st" :class="'st-' + x.tone">{{ x.state }}</span><button v-else-if="x.dialog !== undefined" type="button" class="link" @click.stop="api.openDialog(row, x.dialog)">{{ x.label }}</button><template v-else-if="x.live !== undefined && api.liveOf(x.agent)"><span v-if="x.live === 'count'">, <span class="livenum" :key="api.liveOf(x.agent).files.length">{{ api.liveOf(x.agent).files.length }}</span> files</span><span v-else-if="x.live === 'sign'">, last sign {{ api.age(api.liveOf(x.agent).at) }} ago</span><span v-else-if="x.live === 'now'"><template v-if="api.liveOf(x.agent).doing">now: {{ api.liveOf(x.agent).doing.what }}<span class="dim"> for {{ api.age(api.liveOf(x.agent).doing.since) }}</span></template><template v-else-if="api.liveOf(x.agent).did">last: {{ api.liveOf(x.agent).did.what }}<span class="dim">, {{ api.age(api.liveOf(x.agent).did.at) }} ago</span></template></span><span v-else><button type="button" class="link" @click.stop="api.openDialog(row, 'files')"><span class="livenum" :key="api.liveOf(x.agent).files.length">{{ api.liveOf(x.agent).files.length }}</span> files changed</button> <span class="plus">+{{ api.sum(x.agent, 'plus') }}</span> <span class="minus">-{{ api.sum(x.agent, 'minus') }}</span><span class="dim">, {{ api.committed(x.agent) }} of them committed, {{ api.liveOf(x.agent).commits }} commits</span></span></template>{{ ' ' }}</template></script>
<script type="text/x-template" id="tpl-sec"><div class="sec">
<div v-if="s.sum !== undefined" class="f sum" tabindex="0" role="button" :aria-expanded="String(open)" @click="flip" @keydown.enter.prevent="flip"><span><span class="chev" :class="{ down: open }">&#9654;</span><b>{{ s.label }}</b></span><span class="dim">{{ s.sum }}</span></div>
<div v-else-if="s.label" class="label">{{ s.label }}</div>
<template v-if="s.sum === undefined || open">
<div v-for="(l, i) in lines" :key="i" class="f"><span><sv :v="l.key" :row="row"></sv></span><span><sv :v="l.value" :row="row"></sv></span></div>
<div v-if="s.more" class="f"><span></span><span><button type="button" class="link" @click="api.openDialog(row, s.dialog)">{{ s.more }}</button></span></div>
</template>
</div></script>
<script type="text/x-template" id="tpl-body"><div class="body">
<template v-if="row.options && row.filter === 'open'">
<div v-for="(o, i) in row.options" :key="i" class="opt"><button type="button" class="b" :class="{ pick: o.pick }" @click="api.copy(api.answer(row, o), $event)">{{ o.say ? row.answerAs + ' ' + o.say : 'Copy' }}</button><span>{{ o.means }}<span v-if="o.pick" class="dim"> (Claude's pick)</span></span></div>
<div class="opt"><button type="button" class="b" @click="api.copy(row.answerAs + ' ', $event)">{{ row.answerAs }} ...</button><span class="dim">an answer in your own words</span></div>
</template>
<div :class="row.blocks.length > 1 ? 'side' : 'one'">
<div v-for="(block, bi) in row.blocks" :key="bi" :class="{ narrow: bi > 0 }"><sec v-for="(s, si) in block" :key="si" :s="s" :row="row" :sid="bi + '-' + si"></sec></div>
</div>
<template v-if="row.record.length">
<div class="label">Record</div>
<div v-for="(l, i) in row.record" :key="i" class="f"><span><sv :v="l.key" :row="row"></sv></span><span><sv :v="l.value" :row="row"></sv></span></div>
</template>
</div></script>
<script type="text/x-template" id="tpl-app"><v-app>
<div id="page">
<div id="top">
<h1>Work status</h1>
<span id="made" :class="{ stale: stale }">made {{ madeClock }}, {{ madeAge }} ago<template v-if="stale">; run yarn work watch to keep it current</template></span>
<input id="q" ref="q" type="search" v-model="st.q" autocomplete="off" placeholder="Search everything: w-7, Q15, LAW-4, a file name, a word" @keydown.esc="st.q = ''">
<div v-if="!tabSpec.chips && !tabSpec.filterless" class="seg"><button v-for="s in shows" :key="s[0]" type="button" :aria-pressed="String(st.show === s[0])" @click="st.show = s[0]">{{ s[1] }}</button></div>
</div>
<div id="tabs" role="tablist">
<button v-for="t in tabs" :key="t.id" type="button" role="tab" :aria-selected="String(st.tab === t.id)" @click="go(t.id)" @keydown.left="step(-1)" @keydown.right="step(1)">{{ t.label }}<span v-if="count(t) !== ''" class="n" :class="{ you: t.id === 'waiting' && !words.length && count(t) > 0 }">{{ count(t) }}</span></button>
</div>
<v-chip-group v-if="tabSpec.chips" id="cats" v-model="st.cats" multiple column selected-class="chosen">
<v-chip v-for="g in tabSpec.groups" :key="g.id" :value="g.id" size="small" variant="outlined">{{ g.label }}<span class="cn">{{ inGroup(g.id) }}</span></v-chip>
</v-chip-group>
<div v-if="st.tab === 'timeline'" id="noise"><button type="button" class="cat" :aria-pressed="String(st.noise)" @click="st.noise = !st.noise">agents dispatched and joined, sessions started</button></div>
<div id="list" role="tabpanel" :class="{ live: ready }">
<div class="cols" :style="grid"><span></span><span v-for="c in cols" :key="c.id" :class="{ r: c.right }">{{ c.label }}</span></div>
<template v-for="g in shownGroups" :key="g.id">
<div class="group">{{ g.label }}<span v-if="g.rows.length" class="gn">{{ g.rows.length }}</span><span v-if="g.note && g.rows.length">: {{ g.note }}</span><span v-if="!g.rows.length">: {{ g.empty }}</span><span v-if="g.jump && count(tabOf(g.jump)) > g.rows.length">; <a href="#" @click.prevent="go(g.jump)">all {{ count(tabOf(g.jump)) }} are under {{ tabOf(g.jump).label }}</a></span><template v-if="g.foldable && g.rows.length && !words.length"> <button type="button" class="s" :aria-expanded="String(!g.folded)" @click="fold(g)">{{ g.folded ? 'Show them' : 'Hide them' }}</button></template></div>
<div v-for="row in (g.folded ? [] : g.rows)" :key="row.id" class="row" :class="{ open: isOpen(row), flash: st.flash === row.id }" :data-row="row.id">
<div class="line" :style="grid" tabindex="0" :aria-expanded="String(isOpen(row))" :aria-label="label(row)" @click="toggle(row, $event)" @keydown="key(row, $event)">
<span class="chev">&#9654;</span>
<span v-for="c in cols" :key="c.id" :class="[c.id === 'title' ? 't' : '', c.right ? 'r' : '']"><template v-if="c.id === 'state'"><span v-if="stateOf(row)" class="st" :class="'st-' + stateOf(row).tone">{{ stateOf(row).word }}</span></template><template v-else-if="c.id === 'title'"><b v-if="isNew(row)" class="new">new</b><span v-if="isOpen(row) && row.full" class="full" v-html="row.full.html" @click="refClick($event)"></span><span v-else>{{ row.title }}</span></template><template v-else-if="c.id === 'news'"><span class="age" :key="newsOf(row)">{{ ageOf(row) }}</span></template><sv v-else :v="row.cells[c.id]" :row="row"></sv></span>
</div>
<div v-if="hitOf(row)" class="hit">{{ hitOf(row).where }}: {{ hitOf(row).before }}<mark>{{ hitOf(row).word }}</mark>{{ hitOf(row).after }}</div>
<row-body v-if="isOpen(row)" :row="row"></row-body>
</div>
</template>
<div v-if="!shown.length" class="empty">{{ emptyText }}<template v-for="f in foundElsewhere" :key="f.id"> <a href="#" @click.prevent="go(f.id)">{{ f.label }} {{ f.n }}</a></template></div>
</div>
</div>
<v-dialog v-model="dialogOpen" width="90vw" max-width="1200">
<div v-if="dlg" class="dlg">
<div class="dh"><b>{{ dlg.title }}</b><span class="dim">{{ dlgSum }}</span><input ref="df" type="search" v-model="st.df" placeholder="Filter" autocomplete="off"><button type="button" class="s" @click="dialogOpen = false">Close (Esc)</button></div>
<div class="db">
<template v-if="dlg.kind === 'paper'">
<div v-if="dlg.paper.path" class="pbar"><span class="mono dim">{{ dlg.paper.path }}</span><button type="button" class="s" @click="copy(dlg.paper.path, $event)">Copy path</button><a :href="fileUrl(dlg.paper.path)">open in VS Code</a></div>
<div class="paper" v-html="dlg.paper.html" @click="refClick($event)"></div>
</template>
<template v-else-if="dlg.kind === 'files'">
<div v-if="!dlgFiles.length" class="dim">No file is known to be changed yet.</div>
<template v-for="g in dlgFiles" :key="g.folder">
<div class="fgroup">{{ g.folder }} <span>{{ g.files.length }}</span></div>
<div v-for="f in g.files" :key="f.path" class="fl"><span :class="f.state === 'added' ? 'plus' : f.state === 'deleted' ? 'minus' : ''">{{ f.state }}</span><span><a :href="fileUrl((f.worktree ? f.worktree + '/' : '') + f.path)" :title="f.path + ': opens in VS Code'">{{ f.name }}</a></span><span><template v-if="f.plus !== undefined"><span class="plus">+{{ f.plus }}</span> <span class="minus">-{{ f.minus }}</span></template></span><span class="dim">{{ f.committed ? 'committed' : 'not committed' }}</span><span class="r dim">{{ f.at ? age(f.at) : '' }}</span></div>
</template>
</template>
<template v-else>
<template v-for="(g, gi) in dlgGroups" :key="gi">
<div v-if="g.label" class="fgroup">{{ g.label }} <span>{{ g.lines.length }}</span></div>
<div v-for="(l, i) in g.lines" :key="i" class="f"><span><sv :v="l.key" :row="dlgRow"></sv></span><span><sv :v="l.value" :row="dlgRow"></sv></span></div>
</template>
</template>
</div>
</div>
</v-dialog>
</v-app></script>
`

export const PAGE_LOGIC = String.raw`
(function () {
  'use strict';
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  /** What the timeline hides until asked for. */
  var NOISE = 'noise';

  function strip(html) {
    return String(html).replace(/<[^>]*>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  }

  /** The words of some values, for the search and a row's label. */
  function plain(values) {
    return (values || []).map(function (x) {
      if (x.text !== undefined) return x.text;
      if (x.dim !== undefined) return x.dim;
      if (x.html !== undefined) return strip(x.html);
      if (x.time !== undefined) return full(x.time);
      if (x.commit !== undefined) return x.commit.slice(0, 8);
      if (x.file !== undefined) return (x.label ? x.label + ' ' : '') + x.file;
      if (x.folder !== undefined) return x.folder;
      if (x.ref !== undefined) return x.label || x.ref;
      if (x.code !== undefined) return x.code;
      if (x.state !== undefined) return x.state;
      if (x.dialog !== undefined) return x.label;
      return '';
    }).join(' ');
  }

  function lineText(line) { return plain(line.key) + ' ' + plain(line.value); }

  /** Everything a row says, in parts: what its line shows (no name), then what only opening it or a dialog shows, each under the name of where it is. */
  function parts(row) {
    if (row._p) return row._p;
    var shown = [row.id, row.title, row.state ? row.state.word : ''];
    Object.keys(row.cells || {}).forEach(function (id) { shown.push(plain(row.cells[id])); });
    var out = [{ where: '', text: shown.join(' ') }];
    if (row.full) out.push({ where: '', text: strip(row.full.html) });
    (row.options || []).forEach(function (o) { out.push({ where: 'options', text: (o.say || '') + ' ' + o.means }); });
    (row.blocks || []).forEach(function (block) {
      block.forEach(function (section) {
        section.lines.forEach(function (line) { out.push({ where: section.label || 'details', text: lineText(line) }); });
      });
    });
    (row.record || []).forEach(function (line) { out.push({ where: 'record', text: lineText(line) }); });
    (row.dialogs || []).forEach(function (d) {
      if (d.kind === 'paper') out.push({ where: d.paper.name, text: d.paper.name + ' ' + d.paper.path + ' ' + d.paper.text });
      else if (d.kind === 'files') d.committed.forEach(function (file) { out.push({ where: 'files changed', text: file }); });
      else d.groups.forEach(function (g) { g.lines.forEach(function (line) { out.push({ where: d.title, text: lineText(line) }); }); });
    });
    row._p = out;
    row._all = out.map(function (p) { return p.text; }).join('\n').toLowerCase();
    return out;
  }

  function wordsOf(q) { return String(q || '').toLowerCase().split(/\s+/).filter(Boolean); }

  /** Whether a row holds every word; and where the first word stands when its line does not show it. */
  function matchOf(row, words) {
    if (!words.length) return {};
    var ps = parts(row);
    for (var i = 0; i < words.length; i++) if (row._all.indexOf(words[i]) === -1) return null;
    if (ps[0].text.toLowerCase().indexOf(words[0]) !== -1) return {};
    for (var j = 1; j < ps.length; j++) {
      var at = ps[j].text.toLowerCase().indexOf(words[0]);
      if (at === -1) continue;
      var text = ps[j].text;
      return {
        where: ps[j].where || 'its text',
        before: (at > 50 ? '...' : '') + text.slice(Math.max(0, at - 50), at),
        word: text.slice(at, at + words[0].length),
        after: text.slice(at + words[0].length, at + words[0].length + 90).replace(/\s+/g, ' ') + (text.length > at + words[0].length + 90 ? '...' : '')
      };
    }
    return {};
  }

  /** The rows a tab shows: under its chosen categories (a tab with chips) or the Open / Done / All filter, and the search. A search looks past the timeline's hiding of noise. */
  function visibleRows(rows, tabSpec, st) {
    var words = wordsOf(st.q);
    return rows.filter(function (row) {
      if (row.tab !== tabSpec.id) return false;
      if (tabSpec.chips) { if ((st.cats || []).indexOf(row.group) === -1) return false; }
      else if (!tabSpec.filterless) {
        if (st.show === 'open' && row.filter !== 'open') return false;
        if (st.show === 'done' && row.filter === 'open') return false;
      }
      if (tabSpec.id === 'timeline' && row.group === NOISE && !st.noise && !words.length) return false;
      return matchOf(row, words) !== null;
    });
  }

  /** The Open / Done / All filter that shows a row jumped to: the one chosen when it shows the row, else All. */
  function showFor(row, tabSpec, show) {
    if (tabSpec.chips || tabSpec.filterless || show === 'all') return show;
    return (row.filter === 'open') === (show === 'open') ? show : 'all';
  }

  /** A tab's number: what is open there, as its rows count themselves; while a search is on, how many of its rows match. Nothing for a tab that counts none. */
  function tabCount(rows, tabSpec, st) {
    // While a search is on: the rows the tab would show, so a tab that says 2 shows 2
    if (wordsOf(st.q).length) return visibleRows(rows, tabSpec, st).length;
    var own = rows.filter(function (row) { return row.tab === tabSpec.id; });
    var counted = own.filter(function (row) { return row.count; });
    if (!counted.length) return '';
    return counted.reduce(function (n, row) { return n + (row.filter === 'open' ? row.count : 0); }, 0);
  }

  /** What the address after # says: a tab, perhaps a row of it by its name or one it had, perhaps a dialog of the row. */
  function parseHash(hash, tabIds, rows) {
    var m = /^#([a-z]+)(?:\/([^/]+))?(?:\/(.+))?$/.exec(hash || '');
    if (!m || tabIds.indexOf(m[1]) === -1) return null;
    var id = '', dialog = '';
    try { id = m[2] ? decodeURIComponent(m[2]) : ''; dialog = m[3] ? decodeURIComponent(m[3]) : ''; } catch (e) { id = ''; }
    var found = rows.filter(function (r) { return r.tab === m[1] && (r.id === id || (r.was || []).indexOf(id) !== -1); })[0];
    return { tab: m[1], sel: found ? found.id : '', dialog: found ? dialog : '' };
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /** How long ago, in a word: now, 20 s, 4 min, 5 h, 3 d, then the day. */
  function age(now, iso) {
    var then = Date.parse(iso);
    if (isNaN(then)) return '';
    var s = Math.floor((now - then) / 1000);
    if (s < 10) return 'now';
    if (s < 60) return Math.floor(s / 10) * 10 + ' s';
    if (s < 3600) return Math.floor(s / 60) + ' min';
    if (s < 86400) return Math.floor(s / 3600) + ' h';
    if (s < 7 * 86400) return Math.floor(s / 86400) + ' d';
    var d = new Date(then);
    return d.getDate() + ' ' + MONTHS[d.getMonth()];
  }

  function clock(iso) { var d = new Date(iso); return isNaN(d) ? '' : pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function dayKey(iso) { var d = new Date(iso); return isNaN(d) ? '' : d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function full(iso) { return isNaN(new Date(iso)) ? String(iso) : dayKey(iso) + ' ' + clock(iso); }
  /** A day as a heading: "Today, Friday 20 November". */
  function dayLabel(iso, now) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var name = DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS_LONG[d.getMonth()];
    var key = dayKey(iso);
    if (key === dayKey(new Date(now).toISOString())) return 'Today, ' + name;
    if (key === dayKey(new Date(now - 86400000).toISOString())) return 'Yesterday, ' + name;
    return name;
  }

  /** The clock today, else the day. */
  function short(now, iso) {
    var d = new Date(iso);
    return dayKey(iso) === dayKey(new Date(now).toISOString()) ? clock(iso) : d.getDate() + ' ' + MONTHS[d.getMonth()];
  }

  /** What an option's button copies: the question's number and the option's word, or its meaning when it has no word. */
  function answerOf(answerAs, option) { return answerAs + ' ' + (option.say || option.means); }

  /** When a row last had news: its own, or newer, that of an agent of it at work. */
  function newsOf(row, live) {
    var latest = row.newsAt || '';
    (row.atWork || []).forEach(function (agent) {
      var one = live && live[agent];
      if (one && one.at > latest) latest = one.at;
    });
    return latest;
  }

  /** A row's state: its own, or "quiet 40 min" when it has agents at work and no news for that long. */
  function stateOf(row, live, now, quietMs) {
    if (!row.state) return null;
    if (row.atWork && row.atWork.length) {
      var news = newsOf(row, live);
      if (news && now - Date.parse(news) >= quietMs) return { word: 'quiet ' + age(now, news), tone: 'attn' };
    }
    return row.state;
  }

  /** The files of a Files dialog: what the commits say, with what the live entries of its agents say laid over it; by folder, the newest touched first. A file is linked into an agent's worktree only while that agent is at work: its worktree goes when it stops. */
  function filesOf(dialog, live, atWork) {
    var by = {};
    (dialog.committed || []).forEach(function (path) { by[path] = { path: path, state: 'changed', committed: true }; });
    (dialog.agents || []).forEach(function (agent) {
      var one = live && live[agent];
      if (!one) return;
      one.files.forEach(function (f) {
        by[f.path] = { path: f.path, state: f.state, plus: f.plus, minus: f.minus, committed: f.committed, at: f.at, worktree: (atWork || []).indexOf(agent) !== -1 ? one.worktree : '' };
      });
    });
    var folders = {}, order = [];
    Object.keys(by).sort().forEach(function (path) {
      var cut = path.lastIndexOf('/');
      var folder = cut === -1 ? '.' : path.slice(0, cut);
      if (!folders[folder]) { folders[folder] = []; order.push(folder); }
      by[path].name = path.slice(cut + 1);
      folders[folder].push(by[path]);
    });
    return order.map(function (folder) {
      return { folder: folder, files: folders[folder].sort(function (a, b) { return (b.at || '').localeCompare(a.at || '') || a.path.localeCompare(b.path); }) };
    });
  }

  /** Whether a group's rows are hidden: a folded group, not asked to show them, while no search is on (a search shows what matches). */
  function isFolded(group, tabId, st) {
    if (!group.folded || wordsOf(st.q).length) return false;
    return !(st.unfold || {})[tabId + '/' + group.id];
  }

  var logic = {
    isFolded: isFolded,
    plain: plain, lineText: lineText, wordsOf: wordsOf, matchOf: matchOf, visibleRows: visibleRows, showFor: showFor, tabCount: tabCount,
    parseHash: parseHash, age: age, clock: clock, short: short, dayKey: dayKey, full: full, dayLabel: dayLabel, answerOf: answerOf,
    newsOf: newsOf, stateOf: stateOf, filesOf: filesOf
  };
  globalThis.statusLogic = logic;
})();
`

export const PAGE_APP = String.raw`
(function () {
  'use strict';
  if (!window.Vue || !window.Vuetify || !window.statusData) return;
  var L = window.statusLogic;
  var V = window.Vue;
  var STAMP_VARIABLE = '__STAMP_VARIABLE__';
  var STORE = 'work-status-page';
  var LOOKED = 'work-status-looked';
  var POLL_MS = 4000;
  var STALE_MS = 15 * 60 * 1000;

  var data = V.shallowRef(window.statusData);
  /* When the views were last made: the stamp says it each time, also when the rows are the same. */
  var madeAt = V.ref(window.statusData.madeAt);
  var live = V.shallowRef(window.statusLive || {});
  var now = V.ref(Date.now());
  var width = V.ref(window.innerWidth);
  var tabIds = data.value.tabs.map(function (t) { return t.id; });
  var allCats = data.value.tabs.filter(function (t) { return t.chips; })[0].groups.map(function (g) { return g.id; });

  var st = V.reactive({ tab: 'now', q: '', show: 'open', cats: allCats.slice(), noise: false, open: {}, secs: {}, unfold: {}, sel: '', dialog: '', df: '', flash: '', scroll: 0 });
  try {
    var saved = JSON.parse(sessionStorage.getItem(STORE) || 'null');
    if (saved && typeof saved === 'object') Object.keys(st).forEach(function (k) { if (k !== 'flash' && typeof saved[k] === typeof st[k] && saved[k] !== null) st[k] = saved[k]; });
  } catch (e) { /* no storage: the page still works */ }
  var fromHash = L.parseHash(location.hash, tabIds, data.value.rows);
  if (fromHash) {
    st.tab = fromHash.tab;
    if (fromHash.sel) { st.sel = fromHash.sel; st.open[fromHash.tab + '/' + fromHash.sel] = true; st.dialog = fromHash.dialog; }
    /* A row named by the address, in a folded group: its group opens */
    data.value.rows.forEach(function (r) { if (r.tab === fromHash.tab && r.id === fromHash.sel) st.unfold[r.tab + '/' + r.group] = true; });
  }
  if (tabIds.indexOf(st.tab) === -1) st.tab = tabIds[0];
  /* What is kept of rows that are no more is let go, so it does not grow for ever. */
  (function () {
    var known = {};
    data.value.rows.forEach(function (r) { known[r.tab + '/' + r.id] = true; });
    Object.keys(st.open).forEach(function (k) { if (!known[k]) delete st.open[k]; });
    Object.keys(st.secs).forEach(function (k) { if (!known[k.slice(0, k.lastIndexOf('/'))]) delete st.secs[k]; });
  })();

  /* When he last looked: what the mark "new" goes by, for the whole of this visit. */
  var lookedBefore = '';
  try { lookedBefore = localStorage.getItem(LOOKED) || ''; } catch (e) { /* none */ }
  function looked() { try { localStorage.setItem(LOOKED, new Date().toISOString()); } catch (e) { /* none */ } }
  window.addEventListener('pagehide', looked);
  document.addEventListener('visibilitychange', function () { if (document.hidden) looked(); });

  function load(src, done) {
    var tag = document.createElement('script');
    tag.src = src + '?' + Date.now();
    tag.onload = function () { tag.remove(); done(true); };
    tag.onerror = function () { tag.remove(); done(false); };
    document.head.appendChild(tag);
  }

  function copyText(text, button) {
    var label = button ? button.textContent : '';
    function done() { if (!button) return; button.textContent = 'Copied'; setTimeout(function () { button.textContent = label; }, 1500); }
    function fallback() {
      var area = document.createElement('textarea');
      area.value = text; area.style.position = 'fixed'; area.style.opacity = '0';
      document.body.appendChild(area); area.select();
      try { if (document.execCommand('copy')) done(); } catch (e) { /* ignore */ }
      document.body.removeChild(area);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }

  var app;
  var api = {
    age: function (iso) { return L.age(now.value, iso); },
    full: function (iso) { return L.full(iso); },
    time: function (x) { return x.as === 'age' ? L.age(now.value, x.time) : x.as === 'clock' ? L.clock(x.time) : x.as === 'short' ? L.short(now.value, x.time) : L.full(x.time); },
    hasRepo: function () { return !!data.value.repo; },
    commitUrl: function (sha) { return 'https://github.com/' + data.value.repo + '/commit/' + sha; },
    fileUrl: function (path) { return 'vscode://file/' + encodeURI(data.value.root + '/' + path); },
    copy: function (text, event) { copyText(text, event && event.currentTarget); },
    answer: function (row, option) { return L.answerOf(row.answerAs, option); },
    liveOf: function (agent) { return live.value[agent]; },
    sum: function (agent, what) { return live.value[agent].files.reduce(function (n, f) { return n + (f[what] || 0); }, 0); },
    committed: function (agent) { return live.value[agent].files.filter(function (f) { return f.committed; }).length; },
    jump: function (ref) { app.jump(ref); },
    openDialog: function (row, id) { app.openDialog(row, id); },
    refClick: function (event) { app.refClick(event); },
    secOpen: function (key, section) { return st.secs[key] === undefined ? !section.closed : st.secs[key]; },
    flipSec: function (key, section) { st.secs[key] = !api.secOpen(key, section); }
  };

  var Sv = { props: ['v', 'row'], inject: ['api'], template: '#tpl-sv' };
  var Sec = {
    props: ['s', 'row', 'sid'], inject: ['api'], template: '#tpl-sec', components: { sv: Sv },
    computed: {
      open: function () { return this.api.secOpen(this.row.tab + '/' + this.row.id + '/' + this.sid, this.s); },
      /* A line that holds only what the live file says is left out while that file says nothing of its agent. */
      lines: function () {
        var api = this.api;
        return this.s.lines.filter(function (l) {
          return !(l.value.length && l.value.every(function (x) { return x.live !== undefined && !api.liveOf(x.agent); }));
        });
      }
    },
    methods: { flip: function () { this.api.flipSec(this.row.tab + '/' + this.row.id + '/' + this.sid, this.s); } }
  };
  var Body = { props: ['row'], inject: ['api'], template: '#tpl-body', components: { sv: Sv, sec: Sec } };

  var root = {
    template: '#tpl-app',
    components: { sv: Sv, 'row-body': Body },
    provide: function () { return { api: api }; },
    data: function () { return { st: st, ready: false, shows: [['open', 'Open'], ['done', 'Done'], ['all', 'All']] }; },
    computed: {
      d: function () { return data.value; },
      tabs: function () { return this.d.tabs; },
      tabSpec: function () { var id = st.tab; return this.d.tabs.filter(function (t) { return t.id === id; })[0]; },
      cols: function () { var w = width.value; return this.tabSpec.columns.filter(function (c) { return !c.hideBelow || w >= c.hideBelow; }); },
      grid: function () { return { '--cols': '16px ' + this.cols.map(function (c) { return c.width === '1fr' ? 'minmax(0,760px)' : c.width; }).join(' ') }; },
      words: function () { return L.wordsOf(st.q); },
      shown: function () { return L.visibleRows(this.d.rows, this.tabSpec, st); },
      shownGroups: function () {
        var rows = this.shown, spec = this.tabSpec;
        if (spec.id === 'timeline') {
          var days = [], by = {};
          rows.forEach(function (row) {
            var key = L.dayKey(row.newsAt);
            if (!by[key]) { by[key] = { id: key, label: L.dayLabel(row.newsAt, now.value), rows: [] }; days.push(by[key]); }
            by[key].rows.push(row);
          });
          return days;
        }
        var searching = this.words.length > 0;
        return spec.groups.map(function (g) {
          return { id: g.id, label: g.label, note: g.note, empty: g.empty, jump: g.jump, foldable: !!g.folded, folded: L.isFolded(g, spec.id, st), rows: rows.filter(function (row) { return row.group === g.id; }) };
        }).filter(function (g) { return g.rows.length || (g.empty && !searching && (!spec.chips || st.cats.indexOf(g.id) !== -1)); });
      },
      emptyText: function () {
        if (this.words.length) return 'Nothing on this tab matches.' + (this.foundElsewhere.length ? ' Found on:' : '');
        if (this.tabSpec.chips) return 'Every kind is hidden: choose one above.';
        return st.show === 'open' ? 'Nothing here is open.' : st.show === 'done' ? 'Nothing here is done.' : 'Nothing here.';
      },
      foundElsewhere: function () {
        if (!this.words.length) return [];
        var rows = this.d.rows;
        return this.d.tabs.filter(function (t) { return t.id !== st.tab; }).map(function (t) {
          return { id: t.id, label: t.label, n: L.tabCount(rows, t, st) };
        }).filter(function (f) { return f.n > 0; });
      },
      madeClock: function () { return L.clock(madeAt.value); },
      madeAge: function () { return L.age(now.value, madeAt.value); },
      stale: function () { return now.value - Date.parse(madeAt.value) > STALE_MS; },
      dlgRow: function () {
        if (!st.dialog || !st.sel) return null;
        return this.d.rows.filter(function (r) { return r.tab === st.tab && r.id === st.sel; })[0] || null;
      },
      dlg: function () {
        var row = this.dlgRow;
        if (!row) return null;
        return (row.dialogs || []).filter(function (one) { return one.id === st.dialog; })[0] || null;
      },
      dialogOpen: {
        get: function () { return !!this.dlg; },
        set: function (open) { if (!open) { st.dialog = ''; st.df = ''; } }
      },
      dlgSum: function () {
        var d = this.dlg;
        if (!d) return '';
        if (d.kind !== 'files') return d.sum || '';
        var n = 0, plus = 0, minus = 0, loose = 0;
        L.filesOf(d, live.value, this.dlgRow.atWork).forEach(function (g) { g.files.forEach(function (f) { n += 1; plus += f.plus || 0; minus += f.minus || 0; if (!f.committed) loose += 1; }); });
        return (d.sum ? d.sum + ': ' : '') + n + ' files, +' + plus + ' -' + minus + (loose ? ', ' + loose + ' not committed yet' : '');
      },
      dlgFiles: function () {
        var w = L.wordsOf(st.df);
        return L.filesOf(this.dlg, live.value, this.dlgRow.atWork).map(function (g) {
          return { folder: g.folder, files: g.files.filter(function (f) {
            var text = (f.path + ' ' + f.state + ' ' + (f.committed ? 'committed' : 'not committed')).toLowerCase();
            return w.every(function (word) { return text.indexOf(word) !== -1; });
          }) };
        }).filter(function (g) { return g.files.length; });
      },
      dlgGroups: function () {
        var w = L.wordsOf(st.df);
        return this.dlg.groups.map(function (g) {
          return { label: g.label, lines: g.lines.filter(function (line) {
            var text = L.lineText(line).toLowerCase();
            return w.every(function (word) { return text.indexOf(word) !== -1; });
          }) };
        }).filter(function (g) { return g.lines.length; });
      }
    },
    methods: {
      go: function (tab) { st.tab = tab; st.sel = ''; st.dialog = ''; },
      fold: function (g) { st.unfold[st.tab + '/' + g.id] = g.folded; },
      tabOf: function (id) { return this.d.tabs.filter(function (t) { return t.id === id; })[0]; },
      step: function (by) { var i = tabIds.indexOf(st.tab) + by; if (i >= 0 && i < tabIds.length) this.go(tabIds[i]); },
      count: function (t) { return L.tabCount(this.d.rows, t, st); },
      inGroup: function (id) { var tab = st.tab, words = this.words; return this.d.rows.filter(function (r) { return r.tab === tab && r.group === id && L.matchOf(r, words) !== null; }).length; },
      /* Open when he opened it; a row he never touched is open while a search finds five rows or fewer. One he closed stays closed. */
      isOpen: function (row) {
        var said = st.open[row.tab + '/' + row.id];
        return said !== undefined ? said : this.words.length > 0 && this.shown.length <= 5;
      },
      toggle: function (row, event) {
        if (event && event.target.closest && event.target.closest('a,button')) return;
        var key = row.tab + '/' + row.id;
        st.open[key] = !this.isOpen(row);
        st.sel = st.open[key] ? row.id : '';
      },
      key: function (row, event) {
        var line = event.currentTarget, lines, at;
        if (event.target !== line) return;
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); this.toggle(row); }
        else if (event.key === 'ArrowRight') { st.open[row.tab + '/' + row.id] = true; }
        else if (event.key === 'ArrowLeft') { st.open[row.tab + '/' + row.id] = false; }
        else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          lines = [].slice.call(document.querySelectorAll('#list .line'));
          at = lines.indexOf(line) + (event.key === 'ArrowDown' ? 1 : -1);
          if (lines[at]) lines[at].focus();
        }
      },
      label: function (row) {
        var self = this, state = this.stateOf(row);
        return this.cols.map(function (c) {
          if (c.id === 'state') return state ? state.word : '';
          if (c.id === 'title') return row.title;
          if (c.id === 'news') return self.ageOf(row);
          var said = L.plain(row.cells[c.id]);
          return said && c.label ? c.label + ' ' + said : said;
        }).filter(Boolean).join(', ');
      },
      stateOf: function (row) { return L.stateOf(row, live.value, now.value, this.d.quietMs); },
      newsOf: function (row) { return L.newsOf(row, live.value); },
      ageOf: function (row) { var news = L.newsOf(row, live.value); return news ? L.age(now.value, news) : ''; },
      isNew: function (row) { return !!(row.endedAt && lookedBefore && row.endedAt > lookedBefore); },
      hitOf: function (row) { var hit = L.matchOf(row, this.words); return hit && hit.where && !this.isOpen(row) ? hit : null; },
      age: function (iso) { return L.age(now.value, iso); },
      fileUrl: function (path) { return api.fileUrl(path); },
      copy: function (text, event) { api.copy(text, event); },
      openDialog: function (row, id) {
        st.tab = row.tab; st.sel = row.id; st.dialog = id; st.df = '';
        var self = this;
        V.nextTick(function () { setTimeout(function () { if (self.$refs.df) self.$refs.df.focus(); }, 60); });
      },
      refClick: function (event) {
        var link = event.target.closest ? event.target.closest('a[data-ref]') : null;
        if (!link) return;
        event.preventDefault(); event.stopPropagation();
        this.jump(link.getAttribute('data-ref'));
      },
      jump: function (ref) {
        var rows = this.d.rows;
        var row = rows.filter(function (r) { return r.id === ref; })[0] || rows.filter(function (r) { return (r.was || []).indexOf(ref) !== -1; })[0];
        if (!row) return;
        var spec = this.d.tabs.filter(function (t) { return t.id === row.tab; })[0];
        st.tab = row.tab; st.dialog = '';
        if (spec.chips && st.cats.indexOf(row.group) === -1) st.cats.push(row.group);
        st.show = L.showFor(row, spec, st.show);
        if (row.group === 'noise') st.noise = true;
        /* A row in a folded group is shown: its group opens */
        if (spec.groups.some(function (g) { return g.id === row.group && g.folded; })) st.unfold[row.tab + '/' + row.group] = true;
        if (L.matchOf(row, this.words) === null) st.q = '';
        st.open[row.tab + '/' + row.id] = true; st.sel = row.id; st.flash = row.id;
        V.nextTick(function () {
          var el = document.querySelector('[data-row="' + row.id.replace(/"/g, '') + '"]');
          if (el) el.scrollIntoView({ block: 'center' });
          var line = el && el.querySelector('.line');
          if (line) line.focus({ preventScroll: true });
          setTimeout(function () { st.flash = ''; }, 700);
        });
      }
    },
    mounted: function () {
      var self = this;
      window.scrollTo(0, st.scroll);
      /* News is marked only once the page stands: not everything at its first drawing. */
      setTimeout(function () { self.ready = true; }, 3000);
      window.addEventListener('keydown', function (event) {
        if (event.key !== '/' || /^(INPUT|TEXTAREA)$/.test(event.target.tagName)) return;
        event.preventDefault(); self.$refs.q.focus();
      });
      window.addEventListener('hashchange', function () {
        var next = L.parseHash(location.hash, tabIds, data.value.rows);
        if (!next) return;
        st.tab = next.tab;
        if (next.sel) { st.sel = next.sel; st.open[next.tab + '/' + next.sel] = true; st.dialog = next.dialog; }
      });
    }
  };

  app = V.createApp(root).use(window.Vuetify.createVuetify({
    theme: { defaultTheme: window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light' }
  })).mount('#app');

  V.watch(st, function () {
    try { sessionStorage.setItem(STORE, JSON.stringify(st)); } catch (e) { /* ignore */ }
    var hash = '#' + st.tab + (st.sel ? '/' + encodeURIComponent(st.sel) + (st.dialog ? '/' + encodeURIComponent(st.dialog) : '') : '');
    try { history.replaceState(null, '', hash); } catch (e) { /* ignore */ }
  }, { deep: true });

  var scrollTimer = 0;
  window.addEventListener('scroll', function () { clearTimeout(scrollTimer); scrollTimer = setTimeout(function () { st.scroll = window.scrollY; }, 150); });
  window.addEventListener('resize', function () { width.value = window.innerWidth; });
  setInterval(function () { now.value = Date.now(); }, 10000);

  /* Out of date? The stamp says so, and the rows are loaded again, the page staying as it is. What agents are doing is loaded every time. */
  setInterval(function () {
    load('status.stamp.js', function (ok) {
      if (ok && window[STAMP_VARIABLE + 'At'] && window[STAMP_VARIABLE + 'At'] > madeAt.value) madeAt.value = window[STAMP_VARIABLE + 'At'];
      if (!ok || window[STAMP_VARIABLE] === undefined || window[STAMP_VARIABLE] === data.value.stamp) return;
      load('status.data.js', function (loaded) { if (loaded && window.statusData) { data.value = window.statusData; if (st.dialog && !window.statusData.rows.some(function (r) { return r.tab === st.tab && r.id === st.sel; })) st.dialog = ''; if (window.statusData.madeAt > madeAt.value) madeAt.value = window.statusData.madeAt; now.value = Date.now(); } });
    });
    load('status.live.js', function (ok) { if (ok && window.statusLive) { live.value = window.statusLive; now.value = Date.now(); } });
  }, POLL_MS);
  load('status.live.js', function (ok) { if (ok && window.statusLive) live.value = window.statusLive; });
})();
`
