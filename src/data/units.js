// Темы — исходная нумерация вопросов и упражнений в data/*.js (поле u).
// Разделы — то, что видно в приложении: каждый объединяет несколько тем.
// Прогресс хранится по темам, поэтому перегруппировка разделов его не сбрасывает.
window.TOPICS = {
  1: "Проект и команда", 2: "Kafka и источники", 3: "Spark Streaming", 4: "Spark: как устроен",
  5: "Spark: оптимизация", 6: "Iceberg и Trino", 7: "ClickHouse: как устроен", 8: "ClickHouse: витрины",
  9: "Airflow и батч", 10: "Корректность данных", 11: "Мониторинг и инциденты", 12: "CI/CD и тесты",
  13: "Банк: источники и слои", 14: "dbt: модели и тесты", 15: "SCD2, Greenplum, Hadoop", 16: "Общие вопросы",
  17: "SQL: теория и ловушки", 18: "Python для DE", 19: "Kafka: как устроена", 20: "Моделирование DWH",
  21: "System design для DE", 22: "HR и поведенческие"
};

window.UNITS = [
  { id: 1,  icon: "👥", title: "Проект, команда, поведенческие", tag: "Опыт",       topics: [1, 16, 22], pairs: [
    ["Кластеры Kafka, ClickHouse, Trino", "Платформенная команда"], ["Схема событий заказа", "Бэкенд сервиса заказов"],
    ["Стрим и факт заказов", "Ты"], ["ML-признаки домена", "Коллега по команде"],
    ["Поток событий приложения", "Соседняя команда"], ["Prometheus и Grafana", "SRE"] ] },
  { id: 2,  icon: "📨", title: "Kafka и стриминг",               tag: "Kafka",      topics: [2, 3, 19] },
  { id: 3,  icon: "⚙️", title: "Spark: устройство и настройки",   tag: "Spark",      topics: [4, 5] },
  { id: 4,  icon: "🧊", title: "Iceberg, S3, Trino",              tag: "Lakehouse",  topics: [6] },
  { id: 5,  icon: "🏗️", title: "ClickHouse",                      tag: "ClickHouse", topics: [7, 8] },
  { id: 6,  icon: "🗓️", title: "Airflow, батч, корректность",     tag: "Airflow",    topics: [9, 10] },
  { id: 7,  icon: "🚨", title: "Инциденты, мониторинг, CI/CD",    tag: "Прод",       topics: [11, 12] },
  { id: 8,  icon: "🧱", title: "Банк: слои и dbt",                tag: "dbt",        topics: [13, 14] },
  { id: 9,  icon: "🐘", title: "Greenplum, SCD2, Hadoop",         tag: "Greenplum",  topics: [15] },
  { id: 10, icon: "🧮", title: "SQL и Python",                    tag: "Теория",     topics: [17, 18] },
  { id: 11, icon: "🗺️", title: "Моделирование и system design",   tag: "Архитектура", topics: [20, 21] }
];

window.Q = window.Q || [];
window.D = window.D || [];
var Q = window.Q, D = window.D;
