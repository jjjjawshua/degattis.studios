/* Day, date, year and time at the bottom right. Always Eastern Time, wherever the visitor is. */
var ET = new Intl.DateTimeFormat('en-US', {timeZone:'America/New_York', weekday:'long', year:'numeric', month:'short', day:'numeric', hour:'numeric', minute:'2-digit', second:'2-digit', hour12:true});

export function clockText(when){
  var o = {}; ET.formatToParts(when).forEach(function(p){ o[p.type] = p.value; });
  return [o.weekday, o.month + ' ' + o.day, o.year, o.hour + ':' + o.minute + ':' + o.second + ' ' + o.dayPeriod + ' ET'];
}
// keeps the clock ticking, and calls onDay with the weekday at the start and whenever it changes in New York
export function startClock(el, onDay){
  var day = '';
  (function next(){
    var now = clockText(new Date()); if (now[0] !== day){ day = now[0]; onDay(day.toLowerCase()); }
    el.innerHTML = now.map(function(s){ return '<span>' + s + '</span>'; }).join('');
    setTimeout(next, 1000 - Date.now() % 1000 + 5);   // on the turn of each second, so none is skipped
  })();
}
