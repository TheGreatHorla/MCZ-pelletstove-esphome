/* Pelletkachel Card 1.3.4 — dependency-free Home Assistant custom card.
 * Texts belong in card YAML: title, subtitle and labels. Protocol values stay fixed.
 * SPDX-License-Identifier: MIT. Copyright (c) 2026 MCZ ESPHome contributors.
 */
(() => {
  const LABELS = Object.freeze({
    target: 'Gewenst', decrease: 'Temperatuur verlagen', increase: 'Temperatuur verhogen',
    source_ha: 'HA', source_remote: 'Afstandsbediening',
    no_temperature: 'Geen geldige livingtemperatuur. Auto kan niet starten.',
    living: 'Living', heating: 'Verwarming', mode: 'Modus', power: 'Vermogen',
    fans: 'Ventilatoren', fan1: 'Ventilator 1', fan2: 'Ventilator 2',
    auto: 'Auto', manual: 'Manueel', eco: 'Eco', fan_off: '0',
    turn_on: 'Aanzetten', turn_off: 'Uitzetten', apply: 'Instellingen toepassen',
    last_command: 'Laatste opdracht', on_requested: 'Aan gevraagd',
    off_requested: 'Uit gevraagd', unknown: 'Onbekend', unavailable: 'Niet beschikbaar',
    footer: 'Status op basis van opdrachten',
    off_hint: 'Bij aanzetten worden deze instellingen gebruikt.',
    unknown_hint: 'Nog geen opdracht ontvangen sinds de herstart.',
    pending: 'Bezig…', error: 'Opdracht mislukt. Probeer opnieuw.',
    timeout: 'Geen bevestiging ontvangen. Controleer de huidige stand en probeer zo nodig opnieuw.',
    missing: 'Controleer de entity-ID’s in de kaartconfiguratie:',
    configure: 'Configureer entities.{key} met een {domain}-entiteit.',
    auto_settings: 'Auto-instellingen', auto_threshold: '°C onder doel',
    auto_comparison: 'Vanaf of meer dan', auto_at_least: 'Vanaf', auto_above: 'Meer dan',
    auto_otherwise: 'Anders', auto_active: 'Actief', auto_add: '+ Regel toevoegen',
    auto_remove: 'Regel verwijderen', auto_save: 'Opslaan', auto_cancel: 'Annuleren',
    auto_invalid: 'Gebruik verschillende drempels van 0 tot 30 °C, in stappen van 0,1 °C.',
    auto_changed: 'De opgeslagen regels zijn intussen gewijzigd. Annuleer om ze opnieuw te laden.',
  });
  const DOMAINS = { temperature: 'sensor', target: 'number', last_command: 'sensor', command_mode: 'sensor',
    mode: 'select', power: 'number', fan1: 'select', fan2: 'select',
    turn_on: 'button', turn_off: 'button', apply: 'button', auto_rules: 'text' };
  const DISPLAY_ATTRIBUTES = { target:['min','max','step'], temperature:['unit_of_measurement'],
    mode:['options'], fan1:['options'], fan2:['options'] };
  const MAX_AUTO_RULES = 10;
  const COMMAND_TIMEOUT_MS = 8000;
  const LEVEL_CHOICES = [1,2,3,4,5].map(level=>[level,String(level)]);
  class CommandTimeout extends Error {}
  const CARD_STYLES = `
    :host{display:block;--mcz-accent:var(--warning-color,#ef8500);color:var(--primary-text-color,#212121)}
    *{box-sizing:border-box}ha-card{display:block;overflow:hidden;border-radius:var(--ha-card-border-radius,16px);background:var(--ha-card-background,var(--card-background-color,#fff));border:1px solid var(--divider-color,#e4e4e4);font-family:var(--paper-font-body1_-_font-family,Roboto,Arial,sans-serif)}
    .wrap{padding:20px}header{display:flex;gap:12px;align-items:center;padding-bottom:18px}
    .flame{--mdc-icon-size:34px;color:var(--mcz-accent)}h2{font-size:22px;line-height:1.25;margin:0;font-weight:600;overflow-wrap:anywhere}.subtitle{font-size:14px;color:var(--secondary-text-color,#727272);margin-top:4px;overflow-wrap:anywhere}
    .status{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 0;border-top:1px solid var(--divider-color,#eee)}
    .setpoint-controls{display:flex;align-items:center;gap:8px}.setpoint-controls button{width:34px;padding:5px;min-height:36px;font-size:22px}.setpoint-controls .degrees{font-size:24px;white-space:nowrap}.setpoint .caption{text-align:center}
    .pill{display:inline-block;padding:9px 12px;background:var(--secondary-background-color,#f5f5f5);border-radius:10px;font-size:16px;font-weight:600}
    .pill.on{background:color-mix(in srgb,var(--mcz-accent) 13%,transparent);color:var(--mcz-accent)}.caption{font-size:12px;color:var(--secondary-text-color,#727272);margin-top:6px}.temp{text-align:right;flex-shrink:0}.degrees{font-size:27px;font-weight:600;line-height:1.2}
    section{border-top:1px solid var(--divider-color,#eee);padding-top:16px;margin-top:3px}.section-title{font-size:12px;letter-spacing:1px;text-transform:uppercase;color:var(--secondary-text-color,#727272);font-weight:600;margin:0 0 13px}
    button{font:inherit;color:inherit;cursor:pointer;border:1px solid var(--divider-color,#dedede);background:var(--secondary-background-color,#f7f7f7);min-height:42px;padding:8px 10px;border-radius:9px;transition:background .12s;overflow-wrap:anywhere}
    button:hover:not(:disabled){filter:brightness(.96)}button:focus-visible{outline:3px solid var(--primary-color,#03a9f4);outline-offset:2px}button:disabled{opacity:.45;cursor:not-allowed}
    .power-controls{display:flex;gap:8px;margin-bottom:15px}.power-controls button{flex:1;font-size:17px;min-height:48px;display:flex;gap:9px;align-items:center;justify-content:center}.power-controls ha-icon{--mdc-icon-size:22px}
    .row{display:grid;grid-template-columns:82px minmax(0,1fr);align-items:center;gap:10px;margin:12px 0}.row-label{font-size:14px;overflow-wrap:anywhere}.segments{display:flex;min-width:0}.segments button{border-radius:0;flex:1;min-width:0;padding:7px 3px;font-size:13px}.segments button+button{border-left-width:0}.segments button:first-child{border-radius:8px 0 0 8px}.segments button:last-child{border-radius:0 8px 8px 0}
    button.selected{background:var(--mcz-accent);border-color:var(--mcz-accent);color:#fff;font-weight:600}
    .fan{margin-bottom:15px}.fan-label{display:flex;align-items:center;gap:8px;margin-bottom:9px;font-size:15px;overflow-wrap:anywhere}.fan-label ha-icon{--mdc-icon-size:22px}.apply{width:100%;margin-top:4px;background:transparent;font-weight:600}
    .hint,.footer{font-size:12px;line-height:1.45;color:var(--secondary-text-color,#727272);margin-top:10px}.footer{text-align:center}.error{font-size:13px;line-height:1.5;background:color-mix(in srgb,var(--error-color,#db4437) 10%,transparent);padding:10px;border-radius:8px;overflow-wrap:anywhere;margin-top:12px}
    .auto-toggle{margin-inline-start:auto;min-height:32px;padding:4px 8px;font-size:12px;display:flex;align-items:center;gap:4px}
    .auto-toggle ha-icon{--mdc-icon-size:16px;flex-shrink:0}
    .auto-panel{border-top:1px solid var(--divider-color,#eee);padding:8px 0 12px}
    .auto-table{width:100%;border-collapse:collapse;font-size:13px}
    .auto-table th,.auto-table td{padding:6px 3px;border-bottom:1px solid var(--divider-color,#eee);text-align:center}
    .auto-table th{font-size:12px;font-weight:600;color:var(--secondary-text-color,#727272)}
    .auto-table :is(th,td):first-child{text-align:start}
    .auto-table :is(input,select){font:inherit;color:inherit;min-height:36px;background:var(--secondary-background-color,#f7f7f7);border:1px solid var(--divider-color,#dedede);border-radius:9px;padding:3px 4px}
    .auto-table :is(input,select):focus-visible{outline:3px solid var(--primary-color,#03a9f4);outline-offset:1px;position:relative;z-index:1}
    .auto-condition{display:inline-flex}.auto-condition select{border-start-end-radius:0;border-end-end-radius:0}
    .auto-condition input{width:5.5ch;min-width:0;border-inline-start:0;border-start-start-radius:0;border-end-start-radius:0;text-align:center;appearance:textfield}
    .auto-condition input::-webkit-inner-spin-button{appearance:none}
    .auto-active td:nth-child(2) select,.auto-active td:nth-child(3) select{background:var(--mcz-accent);border-color:var(--mcz-accent);color:#252015;font-weight:600}
    .auto-active-label{color:var(--secondary-text-color,#727272);font-size:12px;margin-top:3px}
    .auto-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
    .auto-panel button{min-height:36px;padding:4px 7px;font-size:13px}
    @media(pointer:coarse){.auto-toggle,.auto-panel :is(button,input,select){min-height:44px}}
    @media(max-width:360px){.wrap{padding:14px}.row{grid-template-columns:1fr;gap:6px}h2{font-size:20px}.degrees{font-size:23px}.pill{font-size:14px}}
  `;
  function element(tag, text, className) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (className) el.className = className;
    return el;
  }
  function decodeAutoRules(state) {
    if (typeof state !== 'string' || state.length > 2 + MAX_AUTO_RULES * 6 ||
        (state.length-2)%6!==0 || !/^[1-5]{2}(?:\d{3}[01][1-5]{2})*$/.test(state)) return null;
    const [power, fan] = [...state.slice(0,2)].map(Number);
    const rows = [];
    let previous = 301;
    for (let offset=2; offset<state.length; offset+=6) {
      const threshold=Number(state.slice(offset,offset+3));
      if (threshold>=previous) return null;
      rows.push({id:offset, threshold:String(threshold/10), inclusive:Number(state[offset+3]),
        power:Number(state[offset+4]), fan:Number(state[offset+5])});
      previous=threshold;
    }
    return {base:state, rows, fallback:{id:0,power,fan}};
  }
  function encodeAutoRules({rows,fallback}) {
    const thresholds=rows.map(row=>({...row, tenths:Math.round(Number(row.threshold)*10)}));
    if (thresholds.some(row=>row.threshold==='' || !Number.isFinite(row.tenths) || row.tenths<0 ||
        row.tenths>300 || Math.abs(Number(row.threshold)-row.tenths/10)>1e-8) ||
        new Set(thresholds.map(row=>row.tenths)).size!==rows.length) return null;
    return `${fallback.power}${fallback.fan}` + thresholds.sort((a,b)=>b.tenths-a.tenths)
      .map(row=>`${String(row.tenths).padStart(3,'0')}${row.inclusive}${row.power}${row.fan}`).join('');
  }
  class PelletkachelCard extends HTMLElement {
    constructor() {
      super(); this.attachShadow({mode:'open'}); this._busy = false;
      this._autoId=100;
    }
    setConfig(config) {
      const labels = {...LABELS, ...(config?.labels || {})};
      for (const [key, domain] of Object.entries(DOMAINS)) {
        const id = config?.entities?.[key];
        if (key==='auto_rules' && id===undefined) continue;
        if (typeof id !== 'string' || !new RegExp(`^${domain}\\.[a-z0-9_]+$`).test(id)) {
          throw new Error(labels.configure.replace('{key}',key).replace('{domain}',domain));
        }
      }
      const targetName=config.entities.target.match(/^number\.((?:[a-z0-9_]+_)?)doeltemperatuur$/);
      const autoRulesId=config.entities.auto_rules ?? (targetName?`text.${targetName[1]}auto_regels`:undefined);
      if (this._autoRulesId !== autoRulesId) {
        this._autoOpen=false; this._autoDraft=null; this._autoError='';
      }
      this._autoRulesId=autoRulesId;
      this._config = {title:'Pelletkachel',subtitle:'MCZ Ego Air 2.0',...config,
        entities:{...config.entities},labels};
      this._signature = ''; this._render();
    }
    set hass(hass) {
      this._hass = hass;
      if (!this._config) return;
      const entities={...this._config.entities, auto_rules:this._autoRulesId};
      const visible=Object.entries(entities).map(([key,id])=>{
        const entity=hass.states[id];
        if (!entity) return null;
        const state=DOMAINS[key]==='button'?this._available(key):entity.state;
        const attrs=Object.hasOwn(DISPLAY_ATTRIBUTES,key)?DISPLAY_ATTRIBUTES[key]:[];
        return [state,...attrs.map(name=>entity.attributes?.[name])];
      });
      const sig=JSON.stringify([hass.locale?.language || hass.language,visible]);
      if (sig !== this._signature) {this._signature = sig;this._render();}
    }
    get hass() {return this._hass;}
    getCardSize() {return 8;}
    getGridOptions() {return {columns:12,rows:'auto',min_columns:6};}
    _text(key) {return String(this._config.labels[key] ?? LABELS[key] ?? key);}
    _entityId(key) {return key==='auto_rules'?this._autoRulesId:this._config.entities[key];}
    _entity(key) {return this._hass?.states[this._entityId(key)];}
    _available(key) {
      const state = this._entity(key)?.state;
      // Buttons normally have 'unknown' before their first press. They are usable.
      return state !== undefined && state !== 'unavailable' &&
        (DOMAINS[key] === 'button' || state !== 'unknown');
    }
    _command() {
      const value = this._entity('command_mode')?.state;
      if (['MANUAL','AUTO','ECO'].includes(value)) return 'on';
      if (value === 'OFF') return 'off';
      return 'unknown';
    }
    _button(text, key, callback, disabled=false, selected=false) {
      const b=element('button',text,selected?'selected':''); b.type='button';
      b.dataset.focusKey=key;b.disabled=disabled || this._busy;
      b.addEventListener('click',callback);return b;
    }
    _icon(name) {const i=element('ha-icon');i.setAttribute('icon',name);return i;}
    async _callService(domain, service, data, deadline=Date.now()+COMMAND_TIMEOUT_MS) {
      let timer;
      const timeout=new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(new CommandTimeout(`No response for ${domain}.${service}`)),
          Math.max(0,deadline-Date.now()));
      });
      try {
        return await Promise.race([this._hass.callService(domain,service,data),timeout]);
      } finally {clearTimeout(timer);}
    }
    _commandError(error) {return this._text(error instanceof CommandTimeout?'timeout':'error');}
    async _call(key, service, data={}) {
      // Never use 'toggle': send explicit ON or OFF, based on the shown command.
      if (this._busy || !this._available(key) || !this._available('command_mode')) return;
      this._busy=true;this._error='';
      try {
        this._render();
        await this._callService(DOMAINS[key],service,{entity_id:this._entityId(key),...data});
      } catch(error) {
        this._error=this._commandError(error);
        console.error('Pelletkachel Card: service call failed',error);
      } finally {this._busy=false;this._render();}
    }
    _choiceMatches(key, value) {
      const state = this._entity(key)?.state;
      return DOMAINS[key] === 'number' ? Number(state) === Number(value) : state === String(value);
    }
    async _setChoice(key, value) {
      if (!this._available(key) || !this._available('command_mode')) throw Error('Device unavailable');
      if (this._choiceMatches(key, value)) return;
      const domain=DOMAINS[key];
      if (domain==='select' && !this._entity(key).attributes.options?.includes(String(value))) {
        throw Error(`Unsupported option ${key}: ${value}; update ESPHome first`);
      }
      // Share a deadline between the service call and the resulting ESPHome state update.
      const deadline=Date.now()+COMMAND_TIMEOUT_MS;
      await this._callService(domain, domain==='select'?'select_option':'set_value', {
        entity_id: this._entityId(key),
        ...(domain==='select'?{option:String(value)}:{value:domain==='number'?Number(value):String(value)}),
      },deadline);
      while (!this._choiceMatches(key, value)) {
        if (!this._available(key) || !this._available('command_mode')) throw Error('Device unavailable');
        const remaining=deadline-Date.now();
        if (remaining<=0) throw new CommandTimeout(`No updated state for ${key}`);
        await new Promise(resolve=>setTimeout(resolve,Math.min(50,remaining)));
      }
    }
    async _change(key, value) {
      if (this._busy || !this._available(key) || !this._available('command_mode')) return;
      const wasOn = this._command() === 'on';
      this._busy = true; this._error = '';
      try {
        this._render();
        // A direct change to a setting managed by Auto takes manual control.
        if (key==='power' || (key==='fan1' && this._entity('mode')?.state==='AUTO')) {
          await this._setChoice('mode','MANUAL');
        }
        await this._setChoice(key, value);
        if (key !== 'target' && wasOn && this._command() === 'on') {
          if (!['apply','mode','power','fan1','fan2','command_mode'].every(k => this._available(k)))
            throw Error('Device unavailable');
          await this._callService('button','press',{entity_id:this._entityId('apply')});
        }
      } catch (error) {
        this._error = this._commandError(error);
        console.error('Pelletkachel Card: change failed', error);
      } finally { this._busy = false; this._render(); }
    }
    async _saveAuto(draft) {
      const value=encodeAutoRules(draft);
      if (this._autoSaving || !value || draft.base!==this._entity('auto_rules')?.state) return;
      this._autoSaving=true; this._autoError='';
      try {
        this._render();
        await this._setChoice('auto_rules',value);
        if (this._autoDraft===draft) this._autoDraft=null;
      } catch (error) {
        if (this._autoDraft===draft) this._autoError=this._commandError(error);
        console.error('Pelletkachel Card: saving Auto rules failed',error);
      } finally { this._autoSaving=false; this._render(); }
    }
    _autoPanel(target, actual) {
      const panel=element('div',undefined,'auto-panel'); panel.id='auto-panel';
      const state=this._entity('auto_rules')?.state;
      const decoded=decodeAutoRules(state);
      const draft=this._autoDraft ?? decoded;
      if (!draft) {
        panel.append(element('div',this._text('unavailable'),'hint'));
        return panel;
      }
      const conflict=Boolean(decoded && state!==draft.base);
      const disabled=this._autoSaving || !decoded || conflict;
      const temperature=Math.fround(actual);
      const setpoint=Math.fround(target);
      const activeRule=decoded && !this._autoDraft && this._command()==='on' && this._entity('mode')?.state==='AUTO' &&
        Number.isFinite(target) && Number.isFinite(actual) ? draft.rows.find(rule=>{
          const boundary=Math.fround(setpoint-Math.fround(Number(rule.threshold)));
          return temperature<boundary || (temperature===boundary && rule.inclusive);
        }) ?? draft.fallback : null;
      let activeRow;
      let activeLabel;
      const markEdited=()=>{
        this._autoDraft=draft; this._autoError='';
        activeRow?.classList.remove('auto-active');activeLabel?.remove();
      };
      const table=element('table',undefined,'auto-table');
      table.setAttribute('aria-label',this._text('auto_settings'));
      const head=table.createTHead().insertRow();
      for (const key of ['auto_threshold','power','fan1','auto_remove']) {
        const cell=element('th',key==='auto_remove'?'':this._text(key));
        cell.scope='col';
        if (key==='auto_remove') cell.setAttribute('aria-label',this._text(key));
        head.append(cell);
      }
      const body=table.createTBody();
      const select=(rule, property, name, choices)=>{
        const field=element('select'); field.setAttribute('aria-label',this._text(name));
        field.dataset.focusKey=`auto-${property}:${rule.id}`; field.disabled=disabled;
        for (const [value,label] of choices) field.add(new Option(label,value));
        field.value=String(rule[property]);
        field.addEventListener('change',()=>{markEdited();rule[property]=Number(field.value);refresh();});
        return field;
      };
      for (const rule of [...draft.rows,draft.fallback]) {
        const row=body.insertRow();
        const condition=row.insertCell();
        if (rule===draft.fallback) condition.textContent=this._text('auto_otherwise');
        else {
          const fields=element('div',undefined,'auto-condition');
          const comparison=select(rule,'inclusive','auto_comparison',[[1,'≥'],[0,'>']]);
          comparison.options[0].setAttribute('aria-label',this._text('auto_at_least'));
          comparison.options[1].setAttribute('aria-label',this._text('auto_above'));
          const threshold=element('input'); threshold.type='number'; threshold.min='0';
          threshold.max='30';threshold.step='0.1';threshold.value=rule.threshold;
          threshold.required=true;threshold.disabled=disabled;threshold.dataset.focusKey=`auto-threshold:${rule.id}`;
          threshold.setAttribute('aria-label',this._text('auto_threshold'));
          threshold.addEventListener('input',()=>{markEdited();rule.threshold=threshold.value;refresh();});
          fields.append(comparison,threshold); condition.append(fields);
        }
        if (rule===activeRule) {
          activeRow=row;row.classList.add('auto-active');
          activeLabel=element('div',this._text('auto_active'),'auto-active-label');condition.append(activeLabel);
        }
        row.insertCell().append(select(rule,'power','power',LEVEL_CHOICES));
        row.insertCell().append(select(rule,'fan','fan1',LEVEL_CHOICES));
        const actions=row.insertCell();
        if (rule!==draft.fallback) {
          const remove=this._button('×',`auto-remove:${rule.id}`,()=>{
            markEdited();draft.rows=draft.rows.filter(item=>item!==rule);this._render('auto-add');
          },disabled);
          remove.setAttribute('aria-label',this._text('auto_remove'));actions.append(remove);
        }
      }
      const actions=element('div',undefined,'auto-actions');
      const add=this._button(this._text('auto_add'),'auto-add',()=>{
        markEdited();
        const used=new Set(draft.rows.map(row=>Math.round(Number(row.threshold)*10)));
        const highest=Math.max(0,...[...used].filter(Number.isFinite));
        let next=(Math.floor(highest/10)+1)*10;
        if (next>300) {
          next=0;
          while (used.has(next)) next++;
        }
        const id=++this._autoId;
        draft.rows.unshift({id,threshold:String(next/10),inclusive:1,power:5,fan:5});
        this._render(`auto-threshold:${id}`);
      },disabled || draft.rows.length>=MAX_AUTO_RULES);
      const save=this._button(this._text('auto_save'),'auto-save',()=>this._saveAuto(draft));
      const cancel=this._button(this._text('auto_cancel'),'auto-cancel',()=>{
        this._autoDraft=null;this._autoError='';this._render('auto-add');
      },this._autoSaving);
      const error=element('div',undefined,'error');error.setAttribute('role','alert');
      actions.append(add,save,cancel);panel.append(table,actions,error);

      const refresh=()=>{
        const value=encodeAutoRules(draft);
        const dirty=this._autoDraft===draft;
        save.disabled=disabled || this._busy || !dirty || !value || value===state || !this._available('command_mode');
        cancel.hidden=!dirty;
        const message=conflict?this._text('auto_changed'):!decoded?this._text('unavailable'):
          !value?this._text('auto_invalid'):this._autoError;
        error.textContent=message;error.hidden=!message;
      };
      refresh();
      return panel;
    }
    _segments(key, choices, disabled) {
      const group=element('div',undefined,'segments');group.setAttribute('role','group');
      group.setAttribute('aria-label',this._text(key));
      for (const [value,label] of choices) {
        const selected=this._choiceMatches(key,value);
        const button=this._button(label,`${key}:${value}`,()=>this._change(key,value),
          disabled || !this._available(key) || (key !== 'power' && !this._entity(key)?.attributes.options?.includes(String(value))),selected);
        button.setAttribute('aria-pressed',String(selected));group.append(button);
      }
      return group;
    }
    _render(focus=this.shadowRoot.activeElement?.dataset.focusKey) {
      if (!this._config || !this._hass) return;
      const missing=Object.entries(this._config.entities).filter(([,id])=>!this._hass.states[id]);
      const online=this._available('command_mode');
      const command=this._command();
      const showAutoSettings=Boolean(this._config.entities.auto_rules || this._entity('auto_rules'));
      const style=element('style',CARD_STYLES);const card=element('ha-card');const wrap=element('div',undefined,'wrap');card.append(wrap);
      const header=element('header');const icon=this._icon('mdi:fire');icon.className='flame';
      const names=element('div');names.append(element('h2',this._config.title),element('div',this._config.subtitle,'subtitle'));
      header.append(icon,names);wrap.append(header);
      if (showAutoSettings) {
        const toggle=this._button(this._text('auto_settings'),'auto-toggle',()=>{
          this._autoOpen=!this._autoOpen;this._render();
        });
        toggle.classList.add('auto-toggle');
        toggle.setAttribute('aria-expanded',String(Boolean(this._autoOpen)));
        if (this._autoOpen) toggle.setAttribute('aria-controls','auto-panel');
        toggle.append(this._icon(this._autoOpen?'mdi:chevron-up':'mdi:chevron-down'));
        header.append(toggle);
      }
      const status=element('div',undefined,'status'),stateBox=element('div',undefined,'setpoint');
      const targetEntity=this._entity('target');
      const target=Number.parseFloat(targetEntity?.state);
      const min=Number(targetEntity?.attributes.min ?? 10),max=Number(targetEntity?.attributes.max ?? 30);
      const step=Number(targetEntity?.attributes.step ?? 0.5);
      const usable=online && this._available('target') && Number.isFinite(target);
      const targetControls=element('div',undefined,'setpoint-controls');
      for (const direction of [-1,1]) {
        const next=Math.round(Math.max(min,Math.min(max,target+direction*step))*10)/10;
        const button=this._button(direction<0?'−':'+',direction<0?'decrease':'increase',
          ()=>this._change('target',next),!usable || (direction<0?target<=min:target>=max));
        button.setAttribute('aria-label',this._text(direction<0?'decrease':'increase'));
        targetControls.append(button);
        if (direction<0) targetControls.append(element('div',Number.isFinite(target)?
          new Intl.NumberFormat(this._hass.locale?.language || this._hass.language || 'nl',
          {minimumFractionDigits:1,maximumFractionDigits:1}).format(target)+' °C':'—','degrees'));
      }
      stateBox.append(targetControls,element('div',this._text('target'),'caption'));
      const temp=element('div',undefined,'temp');const tempState=this._entity('temperature');
      const value=Number.parseFloat(tempState?.state);let formatted='—';
      if (showAutoSettings && this._autoOpen) wrap.append(this._autoPanel(target,value));
      if (Number.isFinite(value)) {
        formatted=new Intl.NumberFormat(this._hass.locale?.language || this._hass.language || 'nl',
          {minimumFractionDigits:1,maximumFractionDigits:1}).format(value)+' '+(tempState.attributes.unit_of_measurement || '°C');
      }
      temp.append(element('div',formatted,'degrees'),element('div',this._text('living'),'caption'));status.append(stateBox,temp);wrap.append(status);
      const heat=element('section');heat.append(element('div',this._text('heating'),'section-title'));
      const power=element('div',undefined,'power-controls');
      // Unknown state keeps a separate OFF button accessible; never assume OFF.
      for (const key of (command==='on'?['turn_off']:command==='off'?['turn_on']:['turn_on','turn_off'])) {
        const button=this._button(this._text(key),key,()=>this._call(key,'press'),!online || !this._available(key) || (key==='turn_on' && this._entity('mode')?.state==='AUTO' && !Number.isFinite(Number.parseFloat(this._entity('temperature')?.state))));
        button.prepend(this._icon(key==='turn_on'?'mdi:power':'mdi:power-off'));power.append(button);
      }
      heat.append(power);
      for (const [key,choices] of [['mode',[['AUTO',this._text('auto')],['MANUAL',this._text('manual')],['ECO',this._text('eco')]]],
        ['power',LEVEL_CHOICES]]) {
        const row=element('div',undefined,'row');row.append(element('div',this._text(key),'row-label'),this._segments(key,choices,!online));heat.append(row);
      }
      wrap.append(heat);
      const fans=element('section');fans.append(element('div',this._text('fans'),'section-title'));
      for (const key of ['fan1','fan2']) {
        const fan=element('div',undefined,'fan'),label=element('div',undefined,'fan-label');
        const choices=[...(key==='fan2'?[['0',this._text('fan_off')]]:[]),...LEVEL_CHOICES,['AUTO',this._text('auto')]];
        label.append(this._icon('mdi:fan'),element('span',this._text(key)));
        fan.append(label,this._segments(key,choices,!online));fans.append(fan);
      }
      if (this._busy) fans.append(element('div',this._text('pending'),'hint'));
      if (online && command!=='on') fans.append(element('div',this._text(command==='off'?'off_hint':'unknown_hint'),'hint'));
      let detail=this._text('unknown');
      try {
        const last=JSON.parse(this._entity('last_command')?.state || '{}');
        if (['OFF','AUTO','MANUAL','ECO'].includes(last.mode)) {
          const modeLabel={OFF:'off_requested',AUTO:'auto',MANUAL:'manual',ECO:'eco'}[last.mode];
          const parts=[this._text(last.source==='remote'?'source_remote':'source_ha'),this._text(modeLabel)];
          if (last.mode!=='OFF') {
            parts.push(this._text('power')+' '+last.power);
            for (const key of ['fan1','fan2']) parts.push(this._text(key)+' '+
              (last[key]===6?this._text('auto'):last[key]===0?this._text('fan_off'):last[key]));
          }
          detail=parts.join(' · ');
        }
      } catch (_) { /* A newly created sensor can still be unknown. */ }
      wrap.append(fans,element('div',this._text('last_command')+': '+detail,'footer'));
      if (this._entity('mode')?.state==='AUTO' && !Number.isFinite(value))
        wrap.append(element('div',this._text('no_temperature'),'hint'));
      if (missing.length) wrap.append(element('div',this._text('missing')+' '+missing.map(([,id])=>id).join(', '),'error'));
      if (this._error) {const error=element('div',this._error,'error');error.setAttribute('role','alert');wrap.append(error);}
      this.shadowRoot.replaceChildren(style,card);
      const control=focus && this.shadowRoot.querySelector(`[data-focus-key="${CSS.escape(focus)}"]`);
      if (control && !control.disabled && !control.hidden) control.focus({preventScroll:true});
    }
  }
  if (!customElements.get('pelletkachel-card')) customElements.define('pelletkachel-card',PelletkachelCard);
  window.customCards=window.customCards || [];
  if (!window.customCards.some(c=>c.type==='pelletkachel-card')) window.customCards.push({
    type:'pelletkachel-card',name:'Pelletkachel Card',description:'MCZ-bediening via ESPHome; configureer entiteiten en labels in YAML.',preview:false,
  });
})();
