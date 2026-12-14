import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {GroveDivider} from '@newjersey/njwds/react';
import '@newjersey/njwds/dist/css/styles.css';
import styles from './proof.module.css';

function Proof(){
 const [open,setOpen]=useState(false);
 return <main className={styles.frame}>
  <h1>Grove React compatibility check</h1>
  <p>Fictional benefits interaction. This checks the library integration, not benefit eligibility.</p>
  <GroveDivider />
  <article className="usa-card">
   <div className="usa-card__container">
    <div className="usa-card__header"><h2 className="usa-card__heading">Food assistance</h2></div>
    <div className="usa-card__body"><p>Explore what an example benefits program could cover.</p></div>
    <div className="usa-card__footer">
     <button type="button" className="usa-button" aria-expanded={open} aria-controls="details" onClick={()=>setOpen(!open)}>{open?'Hide details':'Show details'}</button>
     <p id="details" hidden={!open}>These details are synthetic. No personal information is collected.</p>
    </div>
   </div>
  </article>
 </main>;
}
createRoot(document.getElementById('root')!).render(<Proof />);
