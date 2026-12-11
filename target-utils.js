(function(root){
  function normalizeTargetField(value){
    return String(value??'').replace(/\u3000/g,' ').trim().toLowerCase();
  }
  function isDuplicateTarget(targets,school,department){
    const normalizedSchool=normalizeTargetField(school),normalizedDepartment=normalizeTargetField(department);
    if(!normalizedSchool||!normalizedDepartment)return false;
    return targets.some(target=>normalizeTargetField(target.school)===normalizedSchool&&normalizeTargetField(target.department)===normalizedDepartment);
  }
  const api={normalizeTargetField,isDuplicateTarget};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.GradPathTargetUtils=api;
})(typeof window!=='undefined'?window:globalThis);
