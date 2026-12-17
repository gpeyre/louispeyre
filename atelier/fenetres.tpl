<div role="status" id="storage-warning" class="toast"></div>
<dialog id="search" aria-labelledby="search-title">
  <div class="panel-top">
    <h2 id="search-title">Rechercher une œuvre</h2>
    <button class="plain" aria-label="Fermer la recherche" data-close><svg class="icon" width="23" height="23" aria-hidden="true"><use href="#i-x"/></svg></button>
  </div>
  <label class="search-bar">
    <svg class="icon" width="24" height="24" aria-hidden="true"><use href="#i-search"/></svg>
    <input autofocus type="search" autocomplete="off" id="searchbox" placeholder="Titre, lieu, année…" aria-label="Titre, lieu, année">
  </label>
  <div class="hits" role="status"></div>
  <div class="results"></div>
</dialog>
<dialog id="viewer" aria-labelledby="art-name">
  <div class="view-wrap">
    <div class="view-top">
      <span class="place"></span>
      <div class="view-actions">
        <button class="plain" data-save="" aria-pressed="false" aria-label="Ajouter aux favoris"><svg class="icon" width="23" height="23" aria-hidden="true"><use href="#i-heart"/></svg></button>
        <button class="plain" id="copy" aria-label="Copier le lien" title="Copier le lien"><svg class="icon" width="24" height="24" aria-hidden="true"><use href="#i-link"/></svg></button>
        <button data-close class="plain" aria-label="Fermer" title="Fermer" autofocus><svg class="icon" width="25" height="25" aria-hidden="true"><use href="#i-x"/></svg></button>
      </div>
    </div>
    <div class="stage"><img id="large" alt="" draggable="false"></div>
    <button class="round view-back" data-step="-1" aria-label="Œuvre précédente"><svg class="icon" width="22" height="22" aria-hidden="true"><use href="#i-left"/></svg></button>
    <button class="round view-next" data-step="1" aria-label="Œuvre suivante"><svg class="icon" width="22" height="22" aria-hidden="true"><use href="#i-right"/></svg></button>
    <div class="view-base">
      <div aria-live="polite"><h2 id="art-name"></h2><p class="art-info"></p></div>
      <div class="zoom">
        <button class="plain" aria-label="Réduire" data-zoom="-1"><svg class="icon" width="20" height="20" aria-hidden="true"><use href="#i-minus"/></svg></button>
        <button class="plain" id="scale" title="Réinitialiser le zoom" aria-label="Réinitialiser le zoom">100 %</button>
        <button class="plain" aria-label="Agrandir" data-zoom="1"><svg class="icon" width="20" height="20" aria-hidden="true"><use href="#i-plus"/></svg></button>
      </div>
    </div>
    <div class="toast" role="status"></div>
  </div>
</dialog>
