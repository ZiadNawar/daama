\getenv app_password DAAMA_DB_PASSWORD
CREATE ROLE daama_app LOGIN PASSWORD :'app_password';
REVOKE ALL ON DATABASE daama FROM PUBLIC;
GRANT CONNECT ON DATABASE daama TO daama_app;
CREATE SCHEMA directory AUTHORIZATION daama_app;
ALTER ROLE daama_app IN DATABASE daama SET search_path = directory;
