import {test,expect} from '../fixtures/piloto';
for(const [i,time] of ['15:59:59.000','16:00:00.000','16:00:01.000'].entries()){
  test('TC-0'+(72+i)+' corte regular '+time,async({api})=>{
    await api.preparar();
    await api.config({time:'2026-12-31T'+time+'-05:00'});
    const s=await api.post('next');
    expect(s.passed).toBe(i===0);
    expect(s.decision.rule).toBe(i===0?11:9);
  });
}
for(const [i,time] of ['17:59:59','18:00:00','18:00:01'].entries()){
  test('TC-'+(128+i)+' cierre comercial '+time,async({api})=>{
    await api.config({C15:'2026-12-15',C15At:'2026-12-15T23:00:00Z'});
    await api.preparar('C15');
    await api.config({time:'2026-12-15T'+time+'-05:00'});
    const s=await api.post('next');
    expect(s.passed).toBe(i===0);
    expect(s.decision.rule).toBe(i===0?11:5);
    expect(s.flow).toBe('C15');
  });
}
