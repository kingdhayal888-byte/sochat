// ==========================================
// SOCHAT - MENU.JS (MAAMULKA BOGAGGA OO DHAMMAYSTIRAN)
// ==========================================

function showPage(pageId) {
  // 1. Qari dhammaan bogagga app-ka
  document.querySelectorAll('#app-content .page').forEach(page => {
    page.classList.remove('active');
  });

  // 2. Muuji bogga la doortay
  const targetPage = document.getElementById(pageId);
  if (targetPage) {
    targetPage.classList.add('active');
  }

  // 3. Kor u qaad shaashadda si boggu kor uga bilaabmo
  const appContent = document.getElementById('app-content');
  if (appContent) {
    appContent.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // 4. Midabee badhanka hoose (Bottom Menu) ee firfircoon
  document.querySelectorAll('#bottom-menu button').forEach(btn => {
    btn.classList.remove('active');
    const onClickAttr = btn.getAttribute('onclick');
    if (onClickAttr && onClickAttr.includes(pageId)) {
      btn.classList.add('active');
    }
  });

  // 5. Midabee badhamada sare (Header Actions) haddii la doorto
  document.querySelectorAll('#header-actions button').forEach(btn => {
    const onClickAttr = btn.getAttribute('onclick');
    if (onClickAttr && onClickAttr.includes(pageId)) {
      btn.style.borderColor = '#d4af37';
    } else {
      btn.style.borderColor = '#333';
    }
  });

  // 6. Xakamaynta Kamaradda (Fur marka la galo Camera, xidh marka laga baxo)
  if (pageId === 'page-camera') {
    if (typeof startCamera === 'function') startCamera();
  } else {
    if (typeof stopCamera === 'function') stopCamera();
  }

  // 7. Soo cusboonaysii xogta bogga la furay si toos ah
  if (pageId === 'page-social' && typeof loadSocialFeed === 'function') {
    loadSocialFeed();
  }
  if (pageId === 'page-profile' && auth.currentUser && typeof loadUserPosts === 'function') {
    loadUserPosts(auth.currentUser.uid);
  }
  if (pageId === 'page-live' && typeof loadActiveLives === 'function') {
    loadActiveLives();
  }
  if (pageId === 'page-founder' && typeof loadFounderDashboard === 'function') {
    loadFounderDashboard();
  }
}

// Hubi in bogga Hoyga uu furmo marka app-ku soo kaco
document.addEventListener('DOMContentLoaded', () => {
  console.log("SoChat Menu.js si buuxda ayuu u diyaar yahay.");
});
