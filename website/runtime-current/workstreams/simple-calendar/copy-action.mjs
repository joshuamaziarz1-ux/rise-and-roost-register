  if (action === "pickup-week-copy") {
    validDay(input.week);
    const current=weekStart(storeDay(now));
    if(weekStart(input.week)!==input.week||input.week<current||input.week>addCalendarDays(current,63))bad3('Choose a current or upcoming pickup week.');
    if(b.weeks[input.week]?.status==='approved')bad3('This week is already approved. Existing approval and pickup choices were kept.',409);
    const previous=addCalendarDays(input.week,-7),source=calendarPickups(published,localInstant(previous,'00:00'),ledger,{includeHistory:true}),target=calendarPickups(published,now,ledger,{includeHistory:true});let copied=0;
    for(const offset of [2,3,4]){
      const date=addCalendarDays(input.week,offset),prior=addCalendarDays(previous,offset),windows=target.filter(p=>p.date===date),old=source.filter(p=>p.date===prior);
      if(date<storeDay(now)||Object.hasOwn(b.dates,date)||b.closedDates[date]||!windows.length||windows.every(p=>p.closed))continue;
      b.dates[date]=b.dates[prior]!==false&&!b.closedDates[prior]&&old.some(p=>!p.closed);copied++;
    }
    return {week:input.week,copied,approvalUnchanged:true};
  }
