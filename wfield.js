/* تحضير v3 — العامل: طلب البنشري، شغل البنشري، الديزل، الحوادث، العهدة، الإنذارات */
'use strict';
const Y = {
  ar: {
    mk: { oil: 'تغيير الزيت', filter: 'تغيير الفلاتر', grease: 'التشحيم', tyre: 'فحص الكفرات', brake: 'فحص الفرامل', service: 'الصيانة الدورية', other: 'صيانة' }, maintDue: 'قلابك عليه صيانة مستحقة: {k}', maintList: '🛠 صيانة مستحقة', maintStart: 'ابدأ الشغل', overdue: 'متأخر', soon: 'قرّب',
    jk: { flat: 'بنشر كفر', tyre: 'تغيير كفر', oil: 'تغيير زيت', filter: 'تغيير فلاتر', grease: 'تشحيم', other: 'أخرى' },
    reqTech: '🔧 طلب بنشري', reqWhy: 'وش تحتاج؟', reqPhoto: '📷 صورة (اختياري)', reqSentT: 'تم إرسال طلبك للبناشر', askTech: 'تبي تطلب بنشري الحين؟',
    jobOpen: 'طلبك بانتظار بنشري', jobTaken: '{n} استلم طلبك وهو في الطريق', jobArrived: '{n} وصل ويشتغل الحين', jobDoneT: 'تم الشغل', cancelReq: 'إلغاء الطلب', call: '📞 اتصال',
    fuelBtn: '⛽ تعبئة ديزل', liters: 'عدد اللترات (اختياري)', amountSar: 'المبلغ (ريال) — اختياري', station: 'اسم المحطة', receipt: '📷 صورة الفاتورة (إلزامي)', fuelSaved: 'تم تسجيل التعبئة',
    accBtn: '🚨 بلاغ حادث', accT: 'بلاغ حادث', accHint: 'صوّر الحادث والأضرار (صورة أو فيديو). على الأقل وحدة', injuries: 'فيه إصابات؟', yes: 'نعم', no: 'لا', place: 'المكان', accSent: 'تم إرسال البلاغ للإدارة', addPhoto: '+ صورة', addVideo: '+ فيديو', whatHappened: 'وش صار؟',
    custody: 'عهدتي', warnT: 'الإنذارات', ack: 'اطلعت عليه', wl: { verbal: 'تنبيه شفهي', first: 'إنذار أول', second: 'إنذار ثاني', final: 'إنذار نهائي' },
    cs: { held: 'عندي', returned: 'سلّمتها', lost: 'مفقودة', damaged: 'تالفة' },
    newReqs: 'طلبات جديدة', myJobs: 'شغلي الحالي', take: 'استلام الطلب', release: 'ترك الطلب', arrive: '📍 وصلت — صوّر نفسك', docCase: '📸 توثيق الحالة', finish: '✅ انتهيت — صوّر نفسك',
    workNote: 'وش سويت؟', meterOpt: 'قراءة عداد المعدة (اختياري)', dur: 'المدة', resp: 'وقت الوصول', doneMonth: 'شغلي هذا الشهر', notifOn: '🔔 تفعيل التنبيهات', newJobAlert: 'طلب بنشري جديد',
    selfJob: '+ تسجيل شغل بدون طلب', truckSel: 'المعدة', docsN: 'صور التوثيق: {n}', needDoc: 'صوّر الحالة أولاً (صورة أو فيديو)', taken2: 'تم استلام الطلب', noJobs: 'ما فيه طلبات الحين', jobsCnt: 'عدد الشغلات', avgDur: 'متوسط المدة', from: 'من',
    keepOpen: 'خلّ التطبيق مفتوح عشان توصلك الطلبات أول بأول'
  },
  en: {
    mk: { oil: 'Oil change', filter: 'Filters change', grease: 'Greasing', tyre: 'Tyre check', brake: 'Brake check', service: 'Periodic service', other: 'Maintenance' }, maintDue: 'Your truck has maintenance due: {k}', maintList: '🛠 Maintenance due', maintStart: 'Start job', overdue: 'Overdue', soon: 'Soon',
    jk: { flat: 'Flat tyre', tyre: 'Tyre change', oil: 'Oil change', filter: 'Filters change', grease: 'Greasing', other: 'Other' },
    reqTech: '🔧 Call tyre-man', reqWhy: 'What do you need?', reqPhoto: '📷 Photo (optional)', reqSentT: 'Your request was sent to the tyre-men', askTech: 'Do you want to call a tyre-man now?',
    jobOpen: 'Waiting for a tyre-man', jobTaken: '{n} accepted and is on the way', jobArrived: '{n} arrived and is working', jobDoneT: 'Work done', cancelReq: 'Cancel request', call: '📞 Call',
    fuelBtn: '⛽ Diesel fill', liters: 'Litres (optional)', amountSar: 'Amount (SAR) — optional', station: 'Station name', receipt: '📷 Receipt photo (required)', fuelSaved: 'Fill recorded',
    accBtn: '🚨 Report accident', accT: 'Accident report', accHint: 'Take photos or video of the accident and damage (at least one)', injuries: 'Any injuries?', yes: 'Yes', no: 'No', place: 'Place', accSent: 'Report sent to management', addPhoto: '+ Photo', addVideo: '+ Video', whatHappened: 'What happened?',
    custody: 'My custody items', warnT: 'Warnings', ack: 'I have read it', wl: { verbal: 'Verbal notice', first: 'First warning', second: 'Second warning', final: 'Final warning' },
    cs: { held: 'With me', returned: 'Returned', lost: 'Lost', damaged: 'Damaged' },
    newReqs: 'New requests', myJobs: 'My current jobs', take: 'Accept', release: 'Leave it', arrive: '📍 Arrived — take a selfie', docCase: '📸 Document the job', finish: '✅ Finished — take a selfie',
    workNote: 'What did you do?', meterOpt: 'Equipment meter (optional)', dur: 'Duration', resp: 'Arrival time', doneMonth: 'My work this month', notifOn: '🔔 Turn on alerts', newJobAlert: 'New tyre-man request',
    selfJob: '+ Record a job without a request', truckSel: 'Equipment', docsN: 'Job photos: {n}', needDoc: 'Document the job first (photo or video)', taken2: 'Request accepted', noJobs: 'No requests now', jobsCnt: 'Jobs', avgDur: 'Average time', from: 'from',
    keepOpen: 'Keep the app open to receive requests'
  },
  ur: {
    mk: { oil: 'تیل بدلنا', filter: 'فلٹر بدلنا', grease: 'گریس', tyre: 'ٹائر چیک', brake: 'بریک چیک', service: 'دورانیہ سروس', other: 'مرمت' }, maintDue: 'آپ کی گاڑی کی مرمت کا وقت ہو گیا: {k}', maintList: '🛠 مرمت کا وقت', maintStart: 'کام شروع کریں', overdue: 'تاخیر', soon: 'جلد',
    jk: { flat: 'ٹائر پنکچر', tyre: 'ٹائر بدلنا', oil: 'تیل بدلنا', filter: 'فلٹر بدلنا', grease: 'گریس', other: 'دیگر' },
    reqTech: '🔧 پنکچر والا بلائیں', reqWhy: 'کیا چاہیے؟', reqPhoto: '📷 تصویر (اختیاری)', reqSentT: 'آپ کی درخواست بھیج دی گئی', askTech: 'کیا ابھی پنکچر والا بلانا ہے؟',
    jobOpen: 'پنکچر والے کا انتظار', jobTaken: '{n} نے قبول کیا، راستے میں ہے', jobArrived: '{n} پہنچ گیا اور کام کر رہا ہے', jobDoneT: 'کام ہو گیا', cancelReq: 'درخواست منسوخ', call: '📞 کال',
    fuelBtn: '⛽ ڈیزل بھروایا', liters: 'لیٹر (اختیاری)', amountSar: 'رقم (ریال) — اختیاری', station: 'اسٹیشن کا نام', receipt: '📷 رسید کی تصویر (لازمی)', fuelSaved: 'درج ہو گیا',
    accBtn: '🚨 حادثے کی اطلاع', accT: 'حادثے کی اطلاع', accHint: 'حادثے اور نقصان کی تصویر یا ویڈیو لیں (کم از کم ایک)', injuries: 'کوئی زخمی؟', yes: 'ہاں', no: 'نہیں', place: 'جگہ', accSent: 'اطلاع انتظامیہ کو بھیج دی گئی', addPhoto: '+ تصویر', addVideo: '+ ویڈیو', whatHappened: 'کیا ہوا؟',
    custody: 'میری امانت', warnT: 'وارننگ', ack: 'میں نے پڑھ لیا', wl: { verbal: 'زبانی تنبیہ', first: 'پہلی وارننگ', second: 'دوسری وارننگ', final: 'آخری وارننگ' },
    cs: { held: 'میرے پاس', returned: 'واپس کر دیا', lost: 'گم', damaged: 'خراب' },
    newReqs: 'نئی درخواستیں', myJobs: 'میرا موجودہ کام', take: 'قبول کریں', release: 'چھوڑ دیں', arrive: '📍 پہنچ گیا — اپنی تصویر لیں', docCase: '📸 کام کی تصویر', finish: '✅ کام ختم — اپنی تصویر لیں',
    workNote: 'کیا کام کیا؟', meterOpt: 'مشین کا میٹر (اختیاری)', dur: 'وقت', resp: 'پہنچنے کا وقت', doneMonth: 'اس مہینے کا کام', notifOn: '🔔 اطلاع آن کریں', newJobAlert: 'نئی درخواست',
    selfJob: '+ بغیر درخواست کام درج کریں', truckSel: 'مشین', docsN: 'تصاویر: {n}', needDoc: 'پہلے کام کی تصویر یا ویڈیو لیں', taken2: 'درخواست قبول', noJobs: 'ابھی کوئی درخواست نہیں', jobsCnt: 'کام', avgDur: 'اوسط وقت', from: 'سے',
    keepOpen: 'درخواستیں ملنے کے لیے ایپ کھلی رکھیں'
  }
};
for (const k in Y) Object.assign(L[k], Y[k]);
L.ar.tabs.jobs = 'الطلبات'; L.en.tabs.jobs = 'Requests'; L.ur.tabs.jobs = 'درخواستیں';
L.ar.help.jobs = 'هنا تجيك طلبات السائقين. اضغط «استلام الطلب»، ولما توصل اضغط «وصلت» وصوّر نفسك. صوّر الكفر أو الشغل قبل وبعد. ولما تخلص اضغط «انتهيت» وصوّر نفسك.';
L.en.help.jobs = 'Drivers\' requests arrive here. Tap Accept. When you arrive tap Arrived and take a selfie. Photograph the work before and after. When finished tap Finished and take a selfie.';
L.ur.help.jobs = 'ڈرائیوروں کی درخواستیں یہاں آتی ہیں۔ قبول کریں دبائیں۔ پہنچ کر «پہنچ گیا» دبائیں اور تصویر لیں۔ کام کی تصویر پہلے اور بعد میں لیں۔ ختم ہونے پر «کام ختم» دبائیں اور تصویر لیں۔';
ICON.wrench = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M22.7 19 13.6 9.9c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.4 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4"/></svg>';

/* ---------- عمليات قائمة الانتظار الإضافية ---------- */
async function runOp2(op, f, c) {
  const T = sb.from.bind(sb);
  switch (op.t) {
    case 'job': return T('jobs').insert({ kind: op.kind, note: op.note || null, voice_path: f.voice || null, photo_path: f.photo || null, lat: op.lat, lng: op.lng });
    case 'jobArrive': return sb.rpc('job_arrive', { p_id: op.jid, p_photo: f.photo, p_lat: op.lat, p_lng: op.lng, p_at: op.at });
    case 'jobMedia': return sb.rpc('job_media', { p_id: op.jid, p_path: f.media });
    case 'jobDone': return sb.rpc('job_done', { p_id: op.jid, p_photo: f.photo, p_lat: op.lat, p_lng: op.lng, p_note: op.note || null, p_meter: op.meter, p_at: op.at });
    case 'fuel': return T('fuel').insert({ liters: op.liters, amount: op.amount, station: op.station || null, meter: op.meter, receipt_path: f.receipt });
    case 'acc': return T('accidents').insert({ description: op.text || null, place: op.place || null, injuries: !!op.injuries, lat: op.lat, lng: op.lng, voice_path: f.voice || null, media: Object.keys(f).filter(k => k.startsWith('m')).sort().map(k => f[k]) });
    case 'warnAck': return sb.rpc('warn_ack', { p_id: op.wid });
    case 'care': return T('truck_care').insert({ kind: op.kind, equipment_id: op.e, meter: op.meter, note: op.note || null, video_path: f.video, voice_path: f.voice || null });
    case 'tyre': return T('tyre_changes').insert({ equipment_id: op.e, qty: op.qty, positions: op.pos || null, tyre_state: op.state || null, note: op.note || null, video_path: f.video, voice_path: f.voice || null });
  }
  return { error: { message: 'unknown op ' + op.t } };
}

/* الطلبات مع العمليات اللي لسا ما انرسلت */
function jobsView() {
  const js = W.jobs.map(j => ({ ...j, media: [...(j.media || [])] }));
  for (const op of QCACHE) {
    if (op.t === 'job') js.unshift({ kind: op.kind, note: op.note, code: S.me.code, status: 'open', created_at: op.at, day: rDate(), pend: 1 });
    const j = op.jid && js.find(x => x.id === op.jid); if (!j) continue;
    if (op.t === 'jobArrive' && j.status === 'taken') Object.assign(j, { status: 'arrived', arrive_at: op.at, pend: 1 });
    if (op.t === 'jobMedia') { j.media.push('pending'); j.pend = 1; }
    if (op.t === 'jobDone') Object.assign(j, { status: 'done', done_at: op.at, pend: 1 });
  }
  return js;
}
const openJobs = () => S.me?.is_tech ? jobsView().filter(j => j.status === 'open' && j.code !== S.me.code && j.id) : [];
const unackW = () => W.warns.filter(w => !w.ack_at && !QCACHE.some(o => o.t === 'warnAck' && o.wid === w.id)).length;
const durTxt = (a, b) => a && b ? hT(new Date(b) - new Date(a), S.lang) : '—';

/* ---------- الرئيسية: حالة طلب البنشري + الأزرار ---------- */
function wHomeField() {
  const T = t(), lg = S.lang, me = S.me;
  const mine = jobsView().filter(j => j.code === me.code && ['open', 'taken', 'arrived'].includes(j.status) && j.tech_code !== me.code);
  let h = mine.map(j => `<section class="card jobc st-${j.status}"><div class="sp"><b>🔧 ${esc(T.jk[j.kind] || j.kind)}</b><small class="mut">${fT(j.created_at, lg)}</small></div>
    <p class="big2">${j.status === 'open' ? '⏳ ' + esc(T.jobOpen) : j.status === 'taken' ? '🚗 ' + esc(T.jobTaken.replace('{n}', j.tech_name || '')) : '🛠 ' + esc(T.jobArrived.replace('{n}', j.tech_name || ''))}${j.pend ? ' ⏳' : ''}</p>
    <div class="row2">${j.tech_phone ? `<a class="btn green" href="tel:${esc(j.tech_phone)}">${esc(T.call)}</a>` : '<span></span>'}${j.status !== 'arrived' && j.id ? `<button class="ghost" data-act="jobCancel" data-id="${j.id}">${esc(T.cancelReq)}</button>` : ''}</div></section>`).join('');
  return h;
}
/* الدوام المفتوح (البنشري) */
const OPEN_T = {
  ar: { note: 'دوامك مفتوح: سجّل أي وقت، ما فيه تأخير. وكل شغلة (بنشر، كفرات، زيت…) تصوّر نفسك عند الوصول من صفحة الطلبات.', short: 'دوام مفتوح' },
  en: { note: 'Your hours are open: check in any time, no lateness. For every job (flat, tyres, oil…) take your photo on arrival from the Jobs page.', short: 'Open hours' },
  ur: { note: 'آپ کا وقت کھلا ہے: کسی بھی وقت حاضری لگائیں، دیر کا مسئلہ نہیں۔ ہر کام (پنکچر، ٹائر، تیل…) پر پہنچ کر درخواستوں والے صفحے سے اپنی تصویر لیں۔', short: 'کھلا وقت' },
  ps: { note: 'ستاسو وخت خلاص دی: هر وخت حاضري ولګوئ، ځنډ نشته. د هر کار (پنچر، ټایر، تېل…) لپاره چې ورسېدئ، د غوښتنو له پاڼې خپل عکس واخلئ.', short: 'خلاص وخت' }
};
const openT = () => OPEN_T[S.lang] || OPEN_T.ar;
function wFieldBtns() {
  const T = t(), eq = myEq(rDate()); let h = '';
  const due = (W.maint || []).filter(m => eq && m.equipment_id === eq.id && m.state === 'overdue');
  if (due.length && !S.me.is_tech) h += `<div class="bar warn">🛠 ${esc(T.maintDue.replace('{k}', due.map(m => T.mk[m.kind]).join('، ')))}</div>`;
  h += careDueBar();
  h += `<div class="fbtns"><button class="btn dark" data-act="reqTech">${esc(T.reqTech)}</button><button class="ghost" data-act="fuel">${esc(T.fuelBtn)}</button><button class="ghost red" data-act="acc">${esc(T.accBtn)}</button></div>` + careBtns();
  return h;
}

/* ---------- تبويب البنشري ---------- */
function wJobs() {
  const T = t(), lg = S.lang, me = S.me, js = jobsView(), ym = rYM();
  const open = js.filter(j => j.status === 'open' && j.code !== me.code && j.id);
  const mine = js.filter(j => j.tech_code === me.code && ['taken', 'arrived'].includes(j.status));
  const done = js.filter(j => j.tech_code === me.code && j.status === 'done' && (j.day || '').startsWith(ym));
  const durs = done.filter(j => j.arrive_at && j.done_at).map(j => new Date(j.done_at) - new Date(j.arrive_at));
  const card = (j, body) => `<section class="card jobc st-${j.status}"><div class="sp"><b>🔧 ${esc(T.jk[j.kind] || j.kind)}</b><small class="mut">${rDate(j.created_at)} ${fT(j.created_at, lg)}</small></div>
    <p>${esc(j.req_name || '')} · <b dir="ltr">${esc(j.equipment_id || '')}</b>${j.note ? '<br>' + esc(j.note) : ''}</p>
    ${j.photo_path ? mediaTag(j.photo_path, 'docimg') : ''}${j.voice_path ? `<audio controls preload="none" data-path="${esc(j.voice_path)}"></audio>` : ''}
    ${j.lat ? `<a class="ghost xs" target="_blank" href="https://maps.google.com/?q=${j.lat},${j.lng}">📍 ${esc(T.place)}</a>` : ''}${body}</section>`;
  let h = wPushCard() || (pushOn_() ? '' : `<p class="mut sm center">${esc(T.keepOpen)}</p>`);
  if (mine.length) h += `<h3>${esc(T.myJobs)}</h3>` + mine.map(j => card(j, `
    ${j.req_phone ? `<a class="btn green wide" href="tel:${esc(j.req_phone)}">${esc(T.call)}</a>` : ''}
    ${j.status === 'taken' ? `<button class="btn big" data-act="jobArrive" data-id="${j.id}">${esc(T.arrive)}</button>${j.code !== me.code ? `<button class="ghost wide" data-act="jobRelease" data-id="${j.id}">${esc(T.release)}</button>` : ''}`
      : `<p class="mut">📍 ${fT(j.arrive_at, lg)} · ${esc(T.dur)}: <b>${durTxt(j.arrive_at, new Date())}</b></p><p>${esc(T.docsN.replace('{n}', j.media.length))}</p>
         <div class="row2"><button class="btn dark" data-act="jobMedia" data-id="${j.id}" data-m="photo">📷 ${esc(T.photo2)}</button><button class="btn dark" data-act="jobMedia" data-id="${j.id}" data-m="video">🎥 ${esc(T.video)}</button></div>
         <button class="btn green big" data-act="jobDone" data-id="${j.id}">${esc(T.finish)}</button>`}`)).join('');
  h += `<h3>${esc(T.newReqs)}</h3>` + (open.map(j => card(j, `<button class="btn big" data-act="jobTake" data-id="${j.id}">${esc(T.take)}</button>`)).join('') || `<p class="mut">${esc(T.noJobs)}</p>`);
  const due = (W.maint || []).filter(m => m.state === 'overdue' || m.state === 'soon');
  if (due.length) h += `<h3>${esc(T.maintList)}</h3><section class="card">${due.map(m => `<div class="li"><span><b dir="ltr">${esc(m.equipment_id)}</b> · ${esc(T.mk[m.kind])} <span class="tag ${m.state === 'overdue' ? 'red' : 'amber'}">${esc(T[m.state])}</span></span>${T.jk[m.kind] ? `<button class="btn xs" data-act="jobMaint" data-e="${esc(m.equipment_id)}" data-k="${m.kind}">${esc(T.maintStart)}</button>` : ''}</div>`).join('')}</section>`;
  h += `<button class="btn wide" data-act="tyreNew">${esc(T.tyreBtn)}</button>` + tyreMine();
  h += `<button class="ghost wide" data-act="jobSelf">${esc(T.selfJob)}</button>`;
  h += `<h3>${esc(T.doneMonth)}</h3><div class="grid3 card"><div><small>${esc(T.jobsCnt)}</small><b>${done.length}</b></div><div><small>${esc(T.avgDur)}</small><b>${durs.length ? hT(durs.reduce((a, b) => a + b, 0) / durs.length, lg) : '—'}</b></div><div><small>${esc(T.dur)}</small><b>${hT(durs.reduce((a, b) => a + b, 0), lg)}</b></div></div>
    ${done.map(j => `<div class="card sm"><div class="sp"><b>${esc(T.jk[j.kind] || j.kind)} · ${esc(j.equipment_id || '')}</b><small>${rDate(j.done_at)}</small></div><small class="mut">${esc(j.req_name || '')} · ${esc(T.dur)} ${durTxt(j.arrive_at, j.done_at)}${j.work_note ? ' · ' + esc(j.work_note) : ''}</small></div>`).join('')}`;
  return h + helpBtn('jobs');
}

/* ---------- الوثائق: العهدة ---------- */
function wDocsField() {
  const T = t();
  if (!W.custody.length) return '';
  return `<h3>${esc(T.custody)}</h3><section class="card">${W.custody.map(c => `<div class="li"><span>${c.photo_path ? mediaTag(c.photo_path, 'th sm') : ''} <b>${esc(c.item)}</b>${c.qty > 1 ? ' × ' + c.qty : ''} ${c.serial ? `<small dir="ltr">${esc(c.serial)}</small>` : ''}<br><small class="mut">${c.given_day}${c.returned_day ? ' → ' + c.returned_day : ''}</small></span><span class="tag ${c.status === 'held' ? 'green' : c.status === 'returned' ? '' : 'red'}">${esc(T.cs[c.status])}</span></div>`).join('')}</section>`;
}
/* ---------- الرسائل: الإنذارات ---------- */
function wInboxField() {
  const T = t();
  if (!W.warns.length) return '';
  return `<section class="card"><h3>⚠ ${esc(T.warnT)}</h3>${W.warns.map(w => { const acked = w.ack_at || QCACHE.some(o => o.t === 'warnAck' && o.wid === w.id); return `<div class="warnrow ${acked ? '' : 'new'}"><div class="sp"><b>${esc(T.wl[w.level])}</b><small>${w.day}</small></div><p>${esc(w.reason)}</p>${w.amount ? `<p class="red">−${money(w.amount)} ${esc(T.sar)}</p>` : ''}${acked ? '<small class="mut">✓</small>' : `<button class="btn xs" data-act="warnAck" data-id="${w.id}">${esc(T.ack)}</button>`}</div>`; }).join('')}</section>`;
}

/* ---------- الإجراءات ---------- */
function bindField() { }
async function requestTech(kind, photo, note) {
  const T = t(), loc = await getLoc();
  await enqueue({ t: 'job', kind, note: note || null, at: new Date().toISOString(), lat: loc?.lat ?? null, lng: loc?.lng ?? null, files: { photo } });
  toast(T.reqSentT);
}
function jobSheet() {
  return new Promise(res => {
    const T = t(); let kind = null, photo = null, voice = null;
    const vb = voiceBox(v => voice = v);
    const el = sheet(`<h3>${esc(T.reqWhy)}</h3><div class="chips">${Object.keys(T.jk).map(k => `<button data-k="${k}">${esc(T.jk[k])}</button>`).join('')}</div>
      <button class="ghost wide" id="jp">${esc(T.reqPhoto)}</button><div id="jprev"></div>
      <textarea id="jn" rows="2" class="bigtext" placeholder="${esc(T.details)}"></textarea>${vb.html}
      <div class="row2"><button class="ghost" id="jc">${esc(T.cancel)}</button><button class="btn" id="jo" disabled>${esc(T.send)}</button></div>`, T.dir);
    vb.bind(el);
    el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; el.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x === b)); el.q('#jo').disabled = false; });
    el.q('#jp').onclick = async () => { const v = await capture('photo'); if (v) { photo = v; el.q('#jprev').innerHTML = `<img src="${v}" class="docimg" alt="">`; } };
    el.q('#jc').onclick = () => { el.close(); res(null); };
    el.q('#jo').onclick = () => { el.close(); res({ kind, photo, voice, note: el.q('#jn').value.trim() }); };
  });
}
async function direct(p, ok) {
  const T = t(); if (!navigator.onLine) return toast(T.netErr, true), false;
  const r = await p; if (r.error) { toast(isNetErr(r.error) ? T.netErr : errMsg(r.error), true); await wRefresh(); return false; }
  if (ok) toast(ok); await wRefresh(); return true;
}
async function wActField(act, d) {
  const T = t(), me = S.me, id = d.id ? +d.id : null;
  if (act === 'reqTech') {
    const r = await jobSheet(); if (!r) return;
    const loc = await getLoc();
    await enqueue({ t: 'job', kind: r.kind, note: r.note, at: new Date().toISOString(), lat: loc?.lat ?? null, lng: loc?.lng ?? null, files: { photo: r.photo, voice: r.voice } });
    toast(T.reqSentT); wRender();
  } else if (act === 'jobCancel') {
    if (!await confirmSheet(T.cancelReq + '?')) return;
    await direct(sb.rpc('job_cancel', { p_id: id, p_note: null }), T.cancelReq);
  } else if (act === 'jobTake') {
    await direct(sb.rpc('job_take', { p_id: id }), T.taken2); W.tab = 'jobs'; wRender();
  } else if (act === 'jobRelease') {
    if (!await confirmSheet(T.release + '?')) return;
    await direct(sb.rpc('job_release', { p_id: id }));
  } else if (act === 'jobArrive') {
    const loc = getLoc(), photo = await capture('selfie'); if (!photo) return;
    const p = await loc;
    await enqueue({ t: 'jobArrive', jid: id, at: new Date().toISOString(), lat: p?.lat ?? null, lng: p?.lng ?? null, files: { photo } });
    wRender();
  } else if (act === 'jobMedia') {
    const v = await capture(d.m); if (!v) return;
    await enqueue({ t: 'jobMedia', jid: id, files: { media: v } }); toast(T.sent); wRender();
  } else if (act === 'jobDone') {
    const j = jobsView().find(x => x.id === id); if (!j) return;
    if (!j.media.length) return toast(T.needDoc, true);
    const el = sheet(`<h3>${esc(T.workNote)}</h3><textarea id="wn" rows="3" class="bigtext"></textarea><label class="fl">${esc(T.meterOpt)}<input id="wm" inputmode="decimal" dir="ltr"></label>
      <div class="row2"><button class="ghost" id="wc">${esc(T.cancel)}</button><button class="btn" id="wo">${esc(T.confirm)}</button></div>`, T.dir);
    el.q('#wm').oninput = e => e.target.value = toLatin(e.target.value).replace(/[^\d.]/g, '');
    const r = await new Promise(res => { el.q('#wc').onclick = () => { el.close(); res(null); }; el.q('#wo').onclick = () => { el.close(); res({ note: el.q('#wn').value.trim(), meter: parseFloat(el.q('#wm').value) }); }; });
    if (!r) return;
    const loc = getLoc(), photo = await capture('selfie'); if (!photo) return;
    const p = await loc;
    await enqueue({ t: 'jobDone', jid: id, at: new Date().toISOString(), lat: p?.lat ?? null, lng: p?.lng ?? null, note: r.note, meter: isNaN(r.meter) ? null : r.meter, files: { photo } });
    toast(T.jobDoneT); wRender();
  } else if (act === 'jobSelf') {
    const el = sheet(`<h3>${esc(T.selfJob)}</h3><label class="fl">${esc(T.truckSel)}<select id="se">${W.eqs.map(e => `<option>${esc(e.id)}</option>`).join('')}</select></label>
      <div class="chips">${Object.keys(T.jk).map(k => `<button data-k="${k}">${esc(T.jk[k])}</button>`).join('')}</div><textarea id="sn" rows="2" class="bigtext" placeholder="${esc(T.details)}"></textarea>
      <div class="row2"><button class="ghost" id="sc">${esc(T.cancel)}</button><button class="btn" id="so" disabled>${esc(T.confirm)}</button></div>`, T.dir);
    let kind = null;
    el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; el.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x === b)); el.q('#so').disabled = false; });
    el.q('#sc').onclick = el.close;
    el.q('#so').onclick = async () => { el.close(); await direct(sb.from('jobs').insert({ kind, equipment_id: el.q('#se').value, note: el.q('#sn').value.trim() || null, tech_code: me.code })); W.tab = 'jobs'; wRender(); };
  } else if (act === 'care') {
    return careSheet(d.k === 'oil' ? 'oil' : 'wash');
  } else if (act === 'tyreNew') {
    return tyreSheet();
  } else if (act === 'jobMaint') {
    if (!await confirmSheet(`${d.e} · ${T.mk[d.k]}`, T.maintStart)) return;
    await direct(sb.from('jobs').insert({ kind: d.k, equipment_id: d.e, note: T.mk[d.k], tech_code: me.code })); W.tab = 'jobs'; wRender();
  } else if (act === 'notif') {
    return wPushBtn();
  } else if (act === 'warnAck') {
    await enqueue({ t: 'warnAck', wid: id }); wRender();
  } else if (act === 'fuel') {
    const el = sheet(`<h3>${esc(T.fuelBtn)}</h3><div class="frm1"><button class="btn wide" id="fr">${esc(T.receipt)}</button><div id="fprev"></div>${helpBtn('fuel')}<label class="fl">${esc(T.liters)}<input id="fl" inputmode="decimal" dir="ltr"></label><label class="fl">${esc(T.amountSar)}<input id="fa" inputmode="decimal" dir="ltr"></label>
      <label class="fl">${esc(T.meterOpt)}<input id="fm" inputmode="decimal" dir="ltr"></label><label class="fl">${esc(T.station)}<input id="fs"></label>
</div>
      <div class="row2"><button class="ghost" id="fc">${esc(T.cancel)}</button><button class="btn" id="fo" disabled>${esc(T.save)}</button></div>`, T.dir);
    let rc = null; const num = s => { const v = parseFloat(toLatin(el.q(s).value)); return isNaN(v) ? null : v; };
    el.querySelectorAll('[inputmode=decimal]').forEach(i => i.oninput = () => { i.value = toLatin(i.value).replace(/[^\d.]/g, ''); ok(); });
    const ok = () => el.q('#fo').disabled = !rc;   // الأهم صورة الفاتورة، والأرقام اختيارية
    el.q('#fr').onclick = async () => { const v = await capture('photo'); if (v) { rc = v; el.q('#fprev').innerHTML = `<img src="${v}" class="docimg" alt="">`; ok(); } };
    bindHelp(el); el.q('#fc').onclick = el.close;
    el.q('#fo').onclick = async () => { el.close(); await enqueue({ t: 'fuel', liters: num('#fl'), amount: num('#fa'), meter: num('#fm'), station: el.q('#fs').value.trim(), files: { receipt: rc } }); toast(T.fuelSaved); wRender(); };
  } else if (act === 'acc') {
    const media = []; let voice = null, inj = false;
    const vb = voiceBox(v => voice = v);
    const el = sheet(`<h3>🚨 ${esc(T.accT)}</h3><p class="err">${esc(T.accHint)}</p>${helpBtn('acc')}<div class="row2"><button class="btn dark" id="ap">${esc(T.addPhoto)}</button><button class="btn dark" id="av">${esc(T.addVideo)}</button></div><div id="aprev" class="aprev"></div>
      <p><b>${esc(T.injuries)}</b></p><div class="seg"><button data-i="0" class="on">${esc(T.no)}</button><button data-i="1">${esc(T.yes)}</button></div>
      <label class="fl">${esc(T.place)}<input id="apl"></label><textarea id="at" rows="3" class="bigtext" placeholder="${esc(T.whatHappened)}"></textarea>${vb.html}
      <div class="row2"><button class="ghost" id="ac">${esc(T.cancel)}</button><button class="btn red" id="ao" disabled>${esc(T.send)}</button></div>`, T.dir);
    vb.bind(el); bindHelp(el);
    el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { inj = b.dataset.i === '1'; el.querySelectorAll('[data-i]').forEach(x => x.className = x === b ? (inj ? 'on bad' : 'on') : ''); });
    const add = async m => { const v = await capture(m); if (!v || media.length >= 6) return; media.push(v); el.q('#aprev').insertAdjacentHTML('beforeend', m === 'video' ? `<video src="${v}" class="th"></video>` : `<img src="${v}" class="th" alt="">`); el.q('#ao').disabled = false; };
    el.q('#ap').onclick = () => add('photo'); el.q('#av').onclick = () => add('video');
    el.q('#ac').onclick = el.close;
    el.q('#ao').onclick = async () => {
      el.close(); const p = await getLoc(), files = { voice }; media.forEach((m, i) => files['m' + i] = m);
      await enqueue({ t: 'acc', text: el.q('#at').value.trim(), place: el.q('#apl').value.trim(), injuries: inj, lat: p?.lat ?? null, lng: p?.lng ?? null, files });
      toast(T.accSent); wRender();
    };
  }
}

/* ---------- متابعة الطلبات (والتطبيق مفتوح) ---------- */
function beep() {
  try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.value = .25; o.start(); setTimeout(() => { o.frequency.value = 660; }, 220); setTimeout(() => { o.stop(); a.close(); }, 500); } catch (e) { }
  try { navigator.vibrate && navigator.vibrate([300, 120, 300]); } catch (e) { }
}
function notify(title, body) {
  beep();
  try { if ('Notification' in window && Notification.permission === 'granted') navigator.serviceWorker?.ready.then(r => r.showNotification(title, { body, icon: 'icon-192.png', tag: 'tz-job', renotify: true })).catch(() => { }); } catch (e) { }
}
async function pollJobs() {
  if (S.kind !== 'worker' || !S.me || !navigator.onLine || document.hidden) return;
  const me = S.me, activeMine = W.jobs.some(j => j.code === me.code && ['open', 'taken', 'arrived'].includes(j.status));
  if (!me.is_tech && !activeMine) return;
  const { data, error } = await sb.from('jobs').select('*').gte('day', addDays(rDate(), -3)).order('created_at', { ascending: false }).limit(100);
  if (error || !data) return;
  const T = t(), seen = new Set(JSON.parse(localStorage.getItem('tz-seen-jobs') || '[]')); let changed = false, alert = null;
  for (const j of data) {
    const o = W.jobs.find(x => x.id === j.id);
    if (!o || o.status !== j.status) changed = true;
    if (me.is_tech && j.status === 'open' && j.code !== me.code && !seen.has(j.id)) { seen.add(j.id); alert = [T.newJobAlert, `${T.jk[j.kind] || ''} · ${j.req_name || ''} · ${j.equipment_id || ''}`]; }
    if (o && j.code === me.code && o.status !== j.status && ['taken', 'arrived'].includes(j.status)) alert = ['🔧', j.status === 'taken' ? T.jobTaken.replace('{n}', j.tech_name || '') : T.jobArrived.replace('{n}', j.tech_name || '')];
  }
  localStorage.setItem('tz-seen-jobs', JSON.stringify([...seen].slice(-300)));
  if (!changed) return;
  const ids = new Set(data.map(j => j.id)); W.jobs = [...data, ...W.jobs.filter(j => !ids.has(j.id))];
  if (alert) notify(alert[0], alert[1]);
  if (!document.querySelector('.ov') && !document.activeElement?.matches('input,textarea,select')) wRender();
}
setInterval(pollJobs, 20000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) pollJobs(); });
// شرح الديزل والحادث (زر «إذا ما تعرف اضغط هنا» داخل النافذة)
Object.assign(L.ar.help, { fuel: 'صوّر فاتورة الديزل، هذا الأهم. عدد اللترات والمبلغ والعداد اختيارية: اكتبها إذا تعرفها. بعدين اضغط حفظ.', acc: 'إذا صار حادث: صوّر المكان والسيارة، وسجّل صوتك تشرح وش صار، واكتب إذا فيه إصابات. الموقع ينرسل لحاله للإدارة.' });
Object.assign(L.en.help, { fuel: 'Take a photo of the diesel receipt — that is the important part. Litres, amount and meter are optional. Then tap Save.', acc: 'If there is an accident: photograph the place and the vehicle, record your voice explaining what happened, and say if anyone is injured. Your location is sent to the office automatically.' });
Object.assign(L.ur.help, { fuel: 'ڈیزل کی رسید کی تصویر لیں، یہ سب سے اہم ہے۔ لیٹر، رقم اور میٹر اختیاری ہیں۔ پھر محفوظ کریں دبائیں۔', acc: 'حادثہ ہو تو جگہ اور گاڑی کی تصویر لیں، آواز ریکارڈ کر کے بتائیں کیا ہوا، اور بتائیں کوئی زخمی ہے یا نہیں۔ آپ کی جگہ خود دفتر کو چلی جاتی ہے۔' });
if (L.ps && L.ps.help) Object.assign(L.ps.help, { fuel: 'د ډیزلو د رسید عکس واخلئ، دا تر ټولو مهم دی. لیټر، پیسې او میټر اختیاري دي. بیا «ثبت» کېکاږئ.', acc: 'که حادثه وشوه: د ځای او موټر عکس واخلئ، په غږ ووایاست چې څه وشول، او ووایاست چې څوک ټپي دي که نه. ستاسو ځای پخپله دفتر ته ځي.' });

/* ---------- الإشعارات القوية للعامل ---------- */
Object.assign(L.ar, { pushT: '🔔 شغّل الإشعارات', pushWhy: 'عشان توصلك رسائل الإدارة وأخبار طلباتك حتى لو التطبيق مقفل', pushTech: 'عشان يوصلك طلب البنشر فوراً حتى لو الجوال مقفل', pushIos: 'في الآيفون: اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»، وافتح التطبيق من هناك', pushDenied: 'الإشعارات مقفلة: افتح إعدادات المتصفح ← الإشعارات ← اسمح لهذا الموقع', pushDone: 'تم ✅ الإشعارات شغالة' });
Object.assign(L.en, { pushT: '🔔 Turn on notifications', pushWhy: 'So you get office messages and request updates even when the app is closed', pushTech: 'So tyre requests reach you instantly even when the phone is locked', pushIos: 'On iPhone: tap Share, then “Add to Home Screen”, and open the app from there', pushDenied: 'Notifications are blocked: open browser settings → Notifications → allow this site', pushDone: 'Done ✅ notifications are on' });
Object.assign(L.ur, { pushT: '🔔 نوٹیفکیشن آن کریں', pushWhy: 'تاکہ ایپ بند ہو تب بھی انتظامیہ کے پیغام اور آپ کی درخواست کی خبر ملے', pushTech: 'تاکہ فون بند ہو تب بھی پنکچر کی درخواست فوراً ملے', pushIos: 'آئی فون میں: شیئر بٹن دبائیں، پھر «Add to Home Screen»، اور ایپ وہاں سے کھولیں', pushDenied: 'نوٹیفکیشن بند ہیں: براؤزر کی سیٹنگ ← Notifications ← اس سائٹ کو اجازت دیں', pushDone: 'ہو گیا ✅ نوٹیفکیشن چل رہے ہیں' });
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone;
function wPushCard() {
  if (!PUSH_READY) return '';
  if (pushOn_()) return '';
  const T = t(), tech = S.me?.is_tech;
  if (!pushOk()) return isIOS() ? `<div class="card sm pushc"><b>${esc(T.pushT)}</b><p class="mut sm">${esc(T.pushIos)}</p></div>` : '';
  return `<div class="card sm pushc"><button class="btn wide" onclick="wPushBtn()">${esc(T.pushT)}</button><p class="mut sm center">${esc(tech ? T.pushTech : T.pushWhy)}</p></div>`;
}
async function wPushBtn() {
  const T = t(), r = await pushOn();
  if (r === 'on') { toast(T.pushDone); beep(); wRender(); } else if (r === 'denied') pushDiag(); else if (r === 'unsupported') pushDiag();
}

/* ---------- تغيير الكفرات (للبنشري): فيديو إلزامي يبدأ بلوحة القلاب ثم الكفرات ---------- */
const TYRE_POS = ['fl', 'fr', 'rl', 'rr', 'mid', 'spare'];
function tyreMine() {
  const T = t(), q = QCACHE.filter(o => o.t === 'tyre');
  return q.length ? `<p class="mut sm center">🛞 ${esc(T.tyrePend.replace('{n}', q.length))}</p>` : '';
}
function tyreSheet() {
  const T = t(); let video = null, voice = null; const pos = new Set();
  const vb = voiceBox(v => { voice = v; });
  const el = sheet(`<h3>${esc(T.tyreT)}</h3>
    <label class="fl">${esc(T.truckSel)}<select id="te">${W.eqs.map(e => `<option value="${esc(e.id)}">${esc(e.id)}${e.plate ? ' · ' + esc(e.plate) : ''}</option>`).join('')}</select></label>
    <label class="fl">${esc(T.tyreQty)}<input id="tq" inputmode="numeric" dir="ltr" value="1"></label>
    <p class="mut sm">${esc(T.tyrePosL)}</p><div class="chips">${TYRE_POS.map(k => `<button data-p="${k}">${esc(T.tyrePos[k])}</button>`).join('')}</div>
    <p class="mut sm">${esc(T.tyreStL)}</p><div class="chips">${Object.keys(T.tyreSt).map(k => `<button data-s="${k}">${esc(T.tyreSt[k])}</button>`).join('')}</div>
    <div class="bar warn">🎥 ${esc(T.tyreHint)}</div>
    <button class="btn dark wide" id="tv">🎥 ${esc(T.tyreVid)}</button><div id="tvp"></div>
    <textarea id="tn" rows="2" class="bigtext" placeholder="${esc(T.details)}"></textarea>${vb.html}
    <div class="row2"><button class="ghost" id="tc">${esc(T.cancel)}</button><button class="btn" id="to" disabled>${esc(T.save)}</button></div>`, T.dir);
  vb.bind(el); let state = null;
  const ok = () => el.q('#to').disabled = !(video && el.q('#te').value && +toLatin(el.q('#tq').value) > 0);
  el.q('#tq').oninput = e => { e.target.value = toLatin(e.target.value).replace(/\D/g, '').slice(0, 2); ok(); };
  el.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const k = b.dataset.p; pos.has(k) ? pos.delete(k) : pos.add(k); b.classList.toggle('on', pos.has(k)); });
  el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { state = b.dataset.s; el.querySelectorAll('[data-s]').forEach(x => x.classList.toggle('on', x === b)); });
  el.q('#tv').onclick = async () => { const v = await capture('vlong', T.tyreHint); if (!v) return; video = v; el.q('#tvp').innerHTML = `<video src="${v}" controls class="docimg"></video>`; el.q('#tv').textContent = '🎥 ' + T.retake; ok(); };
  el.q('#tc').onclick = el.close;
  el.q('#to').onclick = async () => {
    el.close();
    await enqueue({ t: 'tyre', e: el.q('#te').value, qty: +toLatin(el.q('#tq').value) || 1, pos: [...pos].map(k => L.ar.tyrePos[k]).join('، '), state: state ? L.ar.tyreSt[state] : null, note: el.q('#tn').value.trim(), at: new Date().toISOString(), ym: rYM(), files: { video, voice } });
    toast(T.tyreDone); wRender();
  };
}
Object.assign(L.ar, { chkMedia: 'صوّر المشكلة (صورة أو فيديو) — إلزامي', tyreBtn: '🛞 تغيير كفرات', tyreT: 'تسجيل تغيير كفرات', tyreQty: 'كم كفر غيّرت؟', tyrePosL: 'مكان الكفرات (اختياري)', tyrePos: { fl: 'أمامي يسار', fr: 'أمامي يمين', rl: 'خلفي يسار', rr: 'خلفي يمين', mid: 'وسط', spare: 'استبنة' }, tyreStL: 'الكفر الجديد (اختياري)', tyreSt: { new: 'جديد', used: 'مستعمل', patch: 'ترقيع / إصلاح' }, tyreHint: 'ابدأ الفيديو بتصوير لوحة القلاب، بعدين امشِ للكفرات وصوّر كل كفر غيّرته. الفيديو لين 5 دقائق.', tyreVid: 'صوّر الفيديو (إلزامي)', tyreDone: 'انحفظ تغيير الكفرات ✅', tyrePend: '{n} فيديو تغيير كفرات بانتظار الإرسال' });
Object.assign(L.en, { chkMedia: 'Document the problem (photo or video) — required', tyreBtn: '🛞 Tyre change', tyreT: 'Record a tyre change', tyreQty: 'How many tyres?', tyrePosL: 'Tyre position (optional)', tyrePos: { fl: 'Front left', fr: 'Front right', rl: 'Rear left', rr: 'Rear right', mid: 'Middle', spare: 'Spare' }, tyreStL: 'New tyre (optional)', tyreSt: { new: 'New', used: 'Used', patch: 'Patched / repaired' }, tyreHint: 'Start the video on the truck number plate, then walk to the tyres and film every tyre you changed. Up to 5 minutes.', tyreVid: 'Record the video (required)', tyreDone: 'Tyre change saved ✅', tyrePend: '{n} tyre-change video(s) waiting to send' });
Object.assign(L.ur, { chkMedia: 'مسئلے کی تصویر یا ویڈیو لیں — لازمی', tyreBtn: '🛞 ٹائر تبدیل کیے', tyreT: 'ٹائر تبدیلی درج کریں', tyreQty: 'کتنے ٹائر بدلے؟', tyrePosL: 'ٹائر کی جگہ (اختیاری)', tyrePos: { fl: 'آگے بائیں', fr: 'آگے دائیں', rl: 'پیچھے بائیں', rr: 'پیچھے دائیں', mid: 'درمیان', spare: 'اسٹپنی' }, tyreStL: 'نیا ٹائر (اختیاری)', tyreSt: { new: 'نیا', used: 'پرانا', patch: 'پنکچر / مرمت' }, tyreHint: 'ویڈیو گاڑی کی نمبر پلیٹ سے شروع کریں، پھر ٹائروں کی طرف جائیں اور ہر بدلا ہوا ٹائر دکھائیں۔ ویڈیو 5 منٹ تک۔', tyreVid: 'ویڈیو بنائیں (لازمی)', tyreDone: 'ٹائر تبدیلی محفوظ ہو گئی ✅', tyrePend: '{n} ٹائر ویڈیو بھیجنے کے انتظار میں' });

/* ---------- غسيل القلاب وتغيير الزيت (السواق والبنشري): فيديو إلزامي يبدأ بلوحة القلاب ---------- */
const CARE_DAYS = 14;
const CARE_L = {
  ar: { wash: '🧽 غسيل القلاب', oil: '🛢 تغيير الزيت', washT: 'تسجيل غسيل القلاب', oilT: 'تسجيل تغيير الزيت',
    washHint: 'الفيديو إلزامي: ابدأ بتصوير لوحة القلاب، بعدين لف حول القلاب وصوّره من كل جهة بعد الغسيل.',
    oilHint: 'الفيديو إلزامي: ابدأ بتصوير لوحة القلاب، بعدين صوّر الزيت الجديد وهو ينصب، وعداد القلاب.',
    vid: 'صوّر الفيديو', meter: 'قراءة العداد (اختياري)', saved: 'انحفظ ✓ وبيوصل للإدارة', pend: '{n} تسجيل ينتظر الإرسال',
    due: 'قلابك {e} له {n} يوم بدون غسيل. اغسله وسجّله بالفيديو.', last: 'آخر غسيل: {d}' },
  en: { wash: '🧽 Truck wash', oil: '🛢 Oil change', washT: 'Record truck wash', oilT: 'Record oil change',
    washHint: 'Video is required: start with the truck plate, then walk around the truck and film every side after washing.',
    oilHint: 'Video is required: start with the truck plate, then film the new oil being poured and the meter.',
    vid: 'Record video', meter: 'Meter reading (optional)', saved: 'Saved ✓ It will reach the office', pend: '{n} records waiting to send',
    due: 'Your truck {e} has not been washed for {n} days. Wash it and record a video.', last: 'Last wash: {d}' },
  ur: { wash: '🧽 گاڑی دھلائی', oil: '🛢 تیل بدلنا', washT: 'گاڑی دھلائی درج کریں', oilT: 'تیل بدلنا درج کریں',
    washHint: 'ویڈیو لازمی ہے: پہلے گاڑی کی نمبر پلیٹ دکھائیں، پھر دھلائی کے بعد گاڑی کے چاروں طرف گھوم کر ویڈیو بنائیں۔',
    oilHint: 'ویڈیو لازمی ہے: پہلے گاڑی کی نمبر پلیٹ دکھائیں، پھر نیا تیل ڈالتے ہوئے اور میٹر کی ویڈیو بنائیں۔',
    vid: 'ویڈیو بنائیں', meter: 'میٹر ریڈنگ (اختیاری)', saved: 'محفوظ ہو گیا ✓ انتظامیہ تک پہنچ جائے گا', pend: '{n} اندراج بھیجنے کے انتظار میں',
    due: 'آپ کی گاڑی {e} کو {n} دن سے نہیں دھویا گیا۔ دھو کر ویڈیو کے ساتھ درج کریں۔', last: 'آخری دھلائی: {d}' },
  ps: { wash: '🧽 د موټر وینځل', oil: '🛢 تېل بدلول', washT: 'د موټر وینځل ثبت کړئ', oilT: 'تېل بدلول ثبت کړئ',
    washHint: 'ویډیو اړینه ده: لومړی د موټر نمبر پلیټ وښایئ، بیا له وینځلو وروسته د موټر شاوخوا وګرځئ او له هرې خوا ویډیو واخلئ.',
    oilHint: 'ویډیو اړینه ده: لومړی د موټر نمبر پلیټ وښایئ، بیا د نوي تېلو اچول او میټر ویډیو کړئ.',
    vid: 'ویډیو واخلئ', meter: 'د میټر شمېر (اختیاري)', saved: 'خوندي شو ✓ ادارې ته به ورسېږي', pend: '{n} ثبتونه د لېږلو په تمه',
    due: 'ستاسو موټر {e} {n} ورځې نه دی وینځل شوی. ویې وینځئ او په ویډیو یې ثبت کړئ.', last: 'وروستی وینځل: {d}' }
};
const careT = () => CARE_L[S.lang] || CARE_L.ar;
function careLoadW() {
  sb.from('truck_care').select('id,kind,equipment_id,day,status,by_code,created_at').order('created_at', { ascending: false }).limit(60)
    .then(r => { W.care = r.error ? null : r.data || []; if (S.kind === 'worker' && W.tab === 'home' && !document.querySelector('.ov')) wRender(); }, () => { W.care = null; });
}
// آخر غسيل للقلاب (المسجّل في السيرفر أو اللي ينتظر الإرسال)
function careLastWash(eqId) {
  const q = QCACHE.filter(o => o.t === 'care' && o.kind === 'wash' && o.e === eqId).map(o => rDate(o.at));
  const s = (W.care || []).filter(x => x.kind === 'wash' && x.status === 'active' && x.equipment_id === eqId).map(x => x.day);
  return [...q, ...s].sort().pop() || null;
}
function careDueBar() {
  const C = careT(), eq = myEq(rDate());
  if (!eq || !W.care || S.me.is_tech) return '';
  const last = careLastWash(eq.id); if (!last) return '';
  const n = Math.floor((new Date(rDate()) - new Date(last)) / 864e5);
  return n >= CARE_DAYS ? `<div class="bar warn">🧽 ${esc(C.due.replace('{e}', eq.id).replace('{n}', n))}</div>` : '';
}
function careBtns() {
  const C = careT(), q = QCACHE.filter(o => o.t === 'care').length;
  return `<div class="row2 carebtns"><button class="ghost" data-act="care" data-k="wash">${esc(C.wash)}</button><button class="ghost" data-act="care" data-k="oil">${esc(C.oil)}</button></div>`
    + (q ? `<p class="mut sm center">⏳ ${esc(C.pend.replace('{n}', q))}</p>` : '');
}
function careSheet(kind) {
  const T = t(), C = careT(); let video = null, voice = null;
  const vb = voiceBox(v => { voice = v; });
  const mine = myEq(rDate()), hint = kind === 'wash' ? C.washHint : C.oilHint;
  const el = sheet(`<h3>${esc(kind === 'wash' ? C.washT : C.oilT)}</h3>
    <label class="fl">${esc(T.truckSel)}<select id="ce">${W.eqs.map(e => `<option value="${esc(e.id)}" ${mine && mine.id === e.id ? 'selected' : ''}>${esc(e.id)}${e.plate ? ' · ' + esc(e.plate) : ''}</option>`).join('')}</select></label>
    <label class="fl">${esc(C.meter)}<input id="cm" inputmode="decimal" dir="ltr"></label>
    <div class="bar warn">🎥 ${esc(hint)}</div>
    <button class="btn dark wide" id="cv">🎥 ${esc(C.vid)}</button><div id="cvp"></div>
    <textarea id="cn" rows="2" class="bigtext" placeholder="${esc(T.details)}"></textarea>${vb.html}
    <div class="row2"><button class="ghost" id="cc">${esc(T.cancel)}</button><button class="btn" id="co" disabled>${esc(T.save)}</button></div>`, T.dir);
  vb.bind(el);
  const ok = () => el.q('#co').disabled = !(video && el.q('#ce').value);
  el.q('#cm').oninput = e => { e.target.value = toLatin(e.target.value).replace(/[^\d.]/g, ''); };
  el.q('#cv').onclick = async () => { const v = await capture('vlong', hint); if (!v) return; video = v; el.q('#cvp').innerHTML = `<video src="${v}" controls class="docimg"></video>`; el.q('#cv').textContent = '🎥 ' + T.retake; ok(); };
  el.q('#cc').onclick = el.close;
  el.q('#co').onclick = async () => {
    const m = parseFloat(toLatin(el.q('#cm').value));
    el.close();
    await enqueue({ t: 'care', kind, e: el.q('#ce').value, meter: isNaN(m) ? null : m, note: el.q('#cn').value.trim(), at: new Date().toISOString(), files: { video, voice } });
    toast(C.saved); wRender();
  };
  ok();
}
