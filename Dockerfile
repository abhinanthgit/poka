# Serves the static FixNest site on port 8080 (works on Red Hat OpenShift)
FROM nginxinc/nginx-unprivileged:stable
COPY index.html admin.html style.css script.js /usr/share/nginx/html/
EXPOSE 8080
