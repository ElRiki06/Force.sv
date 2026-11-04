"use client";
import { useId } from 'react';
import { demoLocations } from '@/data/order-locations';
import { addressInput } from './contracts';
import { z } from 'zod';

export type AddressDraft = z.infer<typeof addressInput>;
export const emptyAddress: AddressDraft={label:'',department:'',municipality:'',address:'',notes:null,is_default:false};
export const validLocation=(department:string,municipality:string)=>!!demoLocations[department]?.includes(municipality);
export function addressDraftErrors(value:AddressDraft):Record<string,string>{
  const parsed=addressInput.safeParse(value);const errors:Record<string,string>={};
  if(!parsed.success)for(const issue of parsed.error.issues){const key=String(issue.path[0]);errors[key]??=issue.message;}
  if(value.department&&!demoLocations[value.department])errors.department='Elige un departamento de la lista para actualizar esta dirección.';
  if(value.municipality&&!validLocation(value.department,value.municipality))errors.municipality='Elige un municipio del departamento seleccionado.';
  return errors;
}
export function AddressFields({value,onChange,errors={},disabled=false}:{value:AddressDraft;onChange:(next:AddressDraft)=>void;errors?:Record<string,string>;disabled?:boolean}){
  const id=useId();const set=(name:keyof AddressDraft,next:string|boolean|null)=>onChange({...value,[name]:next});
  const options=demoLocations[value.department]??[];
  return <fieldset disabled={disabled} className="address-fields"><legend className="sr-only">Datos de la dirección</legend>
    {(['label','department','municipality','address','notes'] as const).map(name=>{
      const labels={label:'Nombre de la dirección',department:'Departamento',municipality:'Municipio',address:'Dirección detallada',notes:'Indicaciones adicionales (opcional)'};
      return <div className="customer-field" key={name}><label htmlFor={`${id}-${name}`}>{labels[name]}</label>
      {name==='department'||name==='municipality'?<select id={`${id}-${name}`} name={name} value={value[name]} disabled={disabled||(name==='municipality'&&!demoLocations[value.department])} aria-invalid={!!errors[name]} aria-describedby={`${id}-${name}-error`} onChange={e=>onChange({...value,[name]:e.target.value,...(name==='department'?{municipality:''}:{})})}>
        <option value="">{name==='department'?'Selecciona tu departamento':'Selecciona tu municipio'}</option>
        {value[name]&&!(name==='department'?Object.keys(demoLocations):options).includes(value[name])&&<option value={value[name]}>{value[name]} · Dirección guardada</option>}
        {(name==='department'?Object.keys(demoLocations):options).map(option=><option key={option}>{option}</option>)}
      </select>:<input id={`${id}-${name}`} name={name} value={value[name]??''} maxLength={name==='label'?60:500} autoComplete={name==='address'?'street-address':undefined} aria-invalid={!!errors[name]} aria-describedby={`${id}-${name}-error`} onChange={e=>set(name,e.target.value|| (name==='notes'?null:''))}/>}
      <small id={`${id}-${name}-error`}>{errors[name]}</small></div>;
    })}
    <p className="order-note">El municipio depende del departamento. Si cambias el departamento, elige nuevamente el municipio.</p>
    <label className="customer-checkbox"><input name="is_default" type="checkbox" checked={value.is_default} onChange={e=>set('is_default',e.target.checked)}/><span>Usar como dirección predeterminada</span></label>
  </fieldset>;
}
