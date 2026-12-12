  if(path==='/api/manage/weekly-ordering'){
    if(actor.role!=='owner')bad5('Only an owner can save the weekly schedule.',403);
    const previous=rrWeeklySettings(ledger);
    if(input.ledgerVersion!==row.ledger_version||input.scheduleVersion!==previous.version)bad5('The schedule or orders changed. Refresh and review before saving.',409);
    if(!rrWeeklyValid(input.schedule))bad5('Choose different opening and closing days/times.');
    m.settings||={};m.settings.weeklyOrdering={open:{day:input.schedule.open.day,time:input.schedule.open.time},close:{day:input.schedule.close.day,time:input.schedule.close.time},version:previous.version+1};
    result={weeklyOrdering:m.settings.weeklyOrdering};description='Weekly Ordering Schedule saved';
  }else
