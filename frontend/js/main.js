/**
 * 全局导航栏交互 + 当前页面高亮
 * 适用于所有页面，无需额外配置
 */
document.addEventListener("DOMContentLoaded", function () {
  const toggleBtn = document.getElementById("mobileToggle");
  const navMenu = document.getElementById("navMenu");

  // 1. 移动端菜单展开/折叠
  if (toggleBtn && navMenu) {
    toggleBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      navMenu.classList.toggle("active");
      const icon = toggleBtn.querySelector("i");
      if (icon) {
        if (navMenu.classList.contains("active")) {
          icon.classList.remove("fa-bars");
          icon.classList.add("fa-times");
        } else {
          icon.classList.remove("fa-times");
          icon.classList.add("fa-bars");
        }
      }
    });

    // 点击链接后关闭菜单
    const navLinks = navMenu.querySelectorAll("a");
    navLinks.forEach((link) => {
      link.addEventListener("click", function () {
        if (window.innerWidth <= 768 && navMenu.classList.contains("active")) {
          navMenu.classList.remove("active");
          const icon = toggleBtn.querySelector("i");
          if (icon) {
            icon.classList.remove("fa-times");
            icon.classList.add("fa-bars");
          }
        }
      });
    });

    // 窗口大小变化时复位
    window.addEventListener("resize", function () {
      if (window.innerWidth > 768 && navMenu.classList.contains("active")) {
        navMenu.classList.remove("active");
        const icon = toggleBtn.querySelector("i");
        if (icon) {
          icon.classList.remove("fa-times");
          icon.classList.add("fa-bars");
        }
      }
    });
  }

  // 2. 自动高亮当前页面对应的导航链接
  const currentPath = window.location.pathname.split("/").pop() || "index.html";
  const navLinksAll = document.querySelectorAll(".nav-menu .nav-link");
  navLinksAll.forEach((link) => {
    const href = link.getAttribute("href");
    if (href === currentPath) {
      link.classList.add("active");
    } else if (currentPath === "index.html" && href === "index.html") {
      link.classList.add("active");
    } else if (currentPath === "" && href === "index.html") {
      link.classList.add("active");
    }
  });
});
