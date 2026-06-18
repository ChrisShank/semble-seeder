import { SembleConnection, SembleConnections } from './elements/semble-connection';
import { SembleCard } from './elements/semble-card';

SembleCard.define();
SembleConnection.define();
SembleConnections.define();

const url = location.origin + location.pathname;

const sembleHeader = document.createElement('semble-header');
const headerConnections = document.createElement('semble-connections');
headerConnections.url = url;
headerConnections.filter = (connection, isSource) => {
  const type = connection.connection.type || 'RELATED';
  if (isSource) {
    return ['SUPPORTS', 'OPPOSES', 'SUPPLEMENT', 'ADDRESSES'].includes(type);
  } else {
    return ['LEADS_TO', 'RELATED', 'EXPLAINER', 'HELPFUL'].includes(type);
  }
};
sembleHeader.appendChild(headerConnections);

const bodyShadow = document.createElement('body-shadow');
const semblePanel = document.createElement('semble-panel');

const sembleFooter = document.createElement('semble-footer');
const footerConnections = document.createElement('semble-connections');
footerConnections.url = url;
footerConnections.filter = (connection, isSource) => {
  const type = connection.connection.type || 'RELATED';
  if (isSource) {
    return ['LEADS_TO', 'RELATED', 'EXPLAINER', 'HELPFUL'].includes(type);
  } else {
    return ['SUPPORTS', 'OPPOSES', 'SUPPLEMENT', 'ADDRESSES'].includes(type);
  }
};
sembleFooter.appendChild(footerConnections);

document.documentElement.prepend(sembleHeader);
document.documentElement.append(bodyShadow, semblePanel, sembleFooter);

// Notes on
// A is the current page you're looking at

// Show B before
// A SUPPORTS B
// A OPPOSES B
// A SUPPLEMENT B
// A ADDRESSES B
// A HELPFUL B
// B LEADS_TO A
// B RELATED A
// B EXPLAINER A

// Show B after
// A LEADS_TO B
// A RELATED B
// A EXPLAINER B
// B SUPPORTS A
// B OPPOSES A
// B SUPPLEMENT A
// B ADDRESSES A
// A HELPFUL B

semblePanel.addEventListener('click', (e) => {
  if (e.target instanceof SembleCard) {
    const path = e.composedPath();
    if (!path.some((el) => el instanceof HTMLAnchorElement)) {
      const url = new URL(e.target.url);
      const el = document.body.querySelector<HTMLAnchorElement>(`a[href="${url}"]`);
      // el?.scrollIntoView({ behavior: 'smooth' });
      el?.focus();
    }
  }
});
