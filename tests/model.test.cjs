process.env.TZ='Europe/Istanbul';
const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../engine.js'),golden=require('../golden.json'),now=1798111800000;
for(const {input,expected} of golden)test(input,()=>{
  const actual=E.create(input,now);
  E.validate(actual);assert.equal(actual.type,expected.type);
  assert.deepEqual(actual,expected);assert.deepEqual(E.create(input,now),actual);
});
test('Reject unknown, malformed, oversized and executable fields',()=>{
  for(const bad of [null,{}, {type:'html'}, {...golden[0].expected,tasks:[{}]}, {...golden[1].expected,html:'x'}, {...golden[1].expected,text:'a'.repeat(1700)}, {...golden[8].expected,values:[NaN]}])assert.throws(()=>E.validate(bad));
});
test('Ambiguous dates require confirmation, impossible dates fail',()=>{
  const c=E.create('Final sınavıma geri sayım koy',now);
  assert.equal(c.target,null);assert.throws(()=>E.validate(c));
  assert.throws(()=>E.create('31 Şubat 2027 geri sayım',now));
});
test('Progress edit preserves original',()=>{
  const a=golden[2].expected;assert.deepEqual(E.edit(a,'İlerleme çubuğu ekle',now),{...a,bar:true});assert.equal(a.bar,false);
});
test('Invalid ranges and unknown requests',()=>{
  for(const s of ['999 dakikalık zamanlayıcı','100 bardak su takibi','xyzq'])assert.throws(()=>E.create(s,now));
});
test('Append, rename and recolor',()=>{
  const a=E.edit(golden[0].expected,'Listeye ders ekle',now);
  assert.equal(a.tasks[2].text,'ders');assert.equal(E.edit(a,'Başlık: Planım',now).title,'Planım');
  assert.equal(E.edit(a,'Mor yap',now).color,'lilac');
});
test('Turkish suffixes, content and intent precedence',()=>{
  assert.equal(E.create('Londra saatini ekle',now).title,'Londra');
  assert.equal(E.create('Ankaranın hava durumunu göster',now).title,'Ankara');
  assert.equal(E.create('Bir not kutusu oluştur',now).text,'');
  assert.equal(E.create('Ders çalışma saatlerim için grafik: 2, 4, 5',now).type,'chart');
  const a=E.create('Bugün yapacaklarım ders çalış, test çöz',now);
  assert.equal(a.tasks.length,2);
  assert.equal(E.edit(a,'Yapılacaklar listesine spor ekle',now).tasks[2].text,'spor');
});
