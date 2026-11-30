/* Owner grants only. This file never sends messages. */
async function loadDepartmentAccess(){
  let host=document.getElementById('departmentAccess');
  if(!host){host=document.createElement('div');host.id='departmentAccess';host.className='card';document.querySelector('#view-bot .page').append(host);}
  host.replaceChildren();
  const h=document.createElement('h3');h.textContent='صلاحيات قوالب كل قسم';host.append(h);
  const notice=document.createElement('p');notice.className='hint';notice.textContent=me?.role==='admin'?'القوالب المشتركة للمدير. حدد أسماء القوالب التي يستطيع موظفو كل قسم استخدامها. البيانات القديمة غير المحددة لقسم تبقى للمدير.':'يرى الموظف بيانات قسمه فقط. بيانات الاتصال والملاحظات والردود القديمة غير المحددة لقسم لا تنتقل تلقائيًا.';host.append(notice);
  if(me?.role!=='admin')return;
  for(const p of phoneNumbers){
    const block=document.createElement('div');block.style.cssText='border-top:1px solid #ddd;padding:14px 0';
    const label=document.createElement('label');label.textContent=p.label||p.display_number||p.phone_number_id;
    const input=document.createElement('input');input.dir='ltr';input.placeholder='template_one, template_two';input.setAttribute('aria-label','أسماء القوالب المسموحة للقسم '+label.textContent);
    const save=document.createElement('button');save.className='btn secondary';save.textContent='حفظ صلاحية القوالب';
    const status=document.createElement('p');status.className='hint';status.setAttribute('role','status');
    block.append(label,input,save,status);host.append(block);
    const url='/api/department-access/'+encodeURIComponent(p.phone_number_id);
    try{const data=await api(url);input.value=data.templates.join(', ');}catch(e){status.textContent=e.message;save.disabled=true;continue;}
    save.onclick=async()=>{save.disabled=true;try{await api(url,{body:{templates:input.value.split(/[,\s]+/).filter(Boolean)}});status.textContent='تم الحفظ';}catch(e){status.textContent=e.message;}finally{save.disabled=false;}};
  }
}
