// Preserve the most recent valid value if an interrupted edit or bad import breaks the primary.
export function readSave(key, valid) {
  for (const suffix of ['', '-backup']) {
    try {
      const value=JSON.parse(localStorage.getItem(key+suffix));
      if(valid(value))return value;
    } catch {}
  }
  return null;
}

export function writeSave(key,value,valid){
  if(!valid(value))return false;
  try {
    const last=readSave(key,valid);
    if(last) localStorage.setItem(key+'-backup',JSON.stringify(last));
    localStorage.setItem(key,JSON.stringify(value));
    return true;
  }catch{return false}
}
