// Параметры, настройки, функции и код: Spark, Kafka, Iceberg/Trino, ClickHouse, Airflow, dbt, Greenplum, SQL.
// Новые типы:  code  — допиши пропуск ⟦ответ⟧ в коде;  write — напиши код сам, проверка по ключевым элементам need
// (внутри элемента «|» — допустимые варианты);  ord с code:true — собери код из строк по порядку.
// u — номер темы (см. TOPICS в units.js).
D.push(

// ================= Spark: параметры =================
{u:4,t:"def",term:"spark.executor.memory",d:"Размер heap-памяти одного executor"},
{u:4,t:"def",term:"spark.executor.cores",d:"Сколько задач executor выполняет одновременно — число ядер на executor"},
{u:4,t:"def",term:"spark.executor.instances",d:"Сколько executors запросить при статическом выделении ресурсов"},
{u:4,t:"def",term:"spark.executor.memoryOverhead",d:"Память пода сверх heap: off-heap, Python-процессы; по умолчанию max(384 МБ, 10% heap)"},
{u:4,t:"def",term:"spark.driver.memory",d:"Память драйвера; важна при collect и broadcast"},
{u:4,t:"def",term:"spark.sql.shuffle.partitions",d:"Число партиций после шаффла в DataFrame и SQL, по умолчанию 200"},
{u:4,t:"def",term:"spark.default.parallelism",d:"Число партиций по умолчанию для операций с RDD"},
{u:4,t:"def",term:"spark.sql.files.maxPartitionBytes",d:"Максимальный размер входной партиции при чтении файлов, по умолчанию 128 МБ"},
{u:4,t:"def",term:"spark.sql.autoBroadcastJoinThreshold",d:"Порог размера таблицы для автоматического broadcast join, по умолчанию 10 МБ; -1 отключает"},
{u:4,t:"def",term:"spark.memory.fraction",d:"Доля heap под единую память execution + storage, по умолчанию 0,6"},
{u:4,t:"def",term:"spark.memory.storageFraction",d:"Доля единой памяти, защищённая от вытеснения кэша, по умолчанию 0,5"},
{u:4,t:"def",term:"spark.serializer",d:"Класс сериализации; для скорости ставят org.apache.spark.serializer.KryoSerializer"},
{u:4,t:"def",term:"spark.dynamicAllocation.enabled",d:"Включает автоматическое добавление и удаление executors по нагрузке"},
{u:4,t:"def",term:"spark.sql.sources.partitionOverwriteMode",d:"static — overwrite стирает всю таблицу; dynamic — только партиции из записываемых данных"},
{u:4,t:"def",term:"spark.sql.session.timeZone",d:"Часовой пояс сессии для преобразований timestamp; в пайплайнах ставят UTC"},
{u:4,t:"def",term:"spark.speculation",d:"Включает повторный запуск медленных задач на другом executor"},
{u:4,t:"def",term:"spark.sql.broadcastTimeout",d:"Сколько ждать построения broadcast-таблицы, по умолчанию 300 секунд"},
{u:5,t:"def",term:"spark.sql.adaptive.enabled",d:"Включает Adaptive Query Execution — перестройку плана по фактической статистике; включён по умолчанию с Spark 3.2"},
{u:5,t:"def",term:"spark.sql.adaptive.coalescePartitions.enabled",d:"AQE склеивает мелкие партиции после шаффла"},
{u:5,t:"def",term:"spark.sql.adaptive.advisoryPartitionSizeInBytes",d:"Целевой размер партиции после шаффла для AQE, по умолчанию 64 МБ"},
{u:5,t:"def",term:"spark.sql.adaptive.skewJoin.enabled",d:"AQE делит перекошенные партиции в sort-merge join"},
{u:5,t:"def",term:"spark.sql.adaptive.skewJoin.skewedPartitionFactor",d:"Во сколько раз партиция должна быть больше медианы, чтобы считаться перекошенной, по умолчанию 5"},
{u:5,t:"def",term:"spark.sql.adaptive.skewJoin.skewedPartitionThresholdInBytes",d:"Минимальный размер партиции, чтобы считаться перекошенной, по умолчанию 256 МБ"},
{u:4,t:"type",q:"Значение по умолчанию spark.sql.shuffle.partitions?",a:["200"]},
{u:4,t:"type",q:"Значение по умолчанию spark.memory.fraction?",a:["0.6","0,6"]},
{u:4,t:"type",q:"Значение по умолчанию spark.sql.files.maxPartitionBytes?",a:["128 МБ","128MB","128m","128 mb"]},
{u:4,t:"type",q:"Каким значением отключают автоматический broadcast join?",a:["-1"]},
{u:4,t:"type",q:"Минимальный memoryOverhead executor по умолчанию?",a:["384 МБ","384MB","384m","384"]},
{u:5,t:"type",q:"Значение по умолчанию advisoryPartitionSizeInBytes в AQE?",a:["64 МБ","64MB","64m","64 mb"]},
{u:5,t:"type",q:"С какой версии Spark AQE включён по умолчанию?",a:["3.2","Spark 3.2"]},
{u:4,t:"mc",q:"Executor: 4 ядра, 16 ГБ. Сколько задач он выполняет одновременно?",ok:"4",no:["16","1"]},
{u:4,t:"mc",q:"Что задаёт число партиций при чтении Parquet-файлов?",ok:"spark.sql.files.maxPartitionBytes",no:["spark.sql.shuffle.partitions","spark.default.parallelism"]},
{u:4,t:"mc",q:"df.write.mode(\"overwrite\").insertInto(t) стёр всю таблицу вместо одной партиции. Что забыли?",ok:"spark.sql.sources.partitionOverwriteMode=dynamic",no:["spark.sql.adaptive.enabled=true","spark.speculation=true"]},
{u:4,t:"multi",q:"Какие параметры задают ресурсы executor на Kubernetes?",ok:["spark.executor.memory","spark.executor.cores","spark.executor.instances","spark.executor.memoryOverhead"],no:["spark.sql.shuffle.partitions","spark.sql.session.timeZone"]},
{u:5,t:"multi",q:"Какие параметры относятся к AQE?",ok:["spark.sql.adaptive.enabled","spark.sql.adaptive.coalescePartitions.enabled","spark.sql.adaptive.skewJoin.enabled","spark.sql.adaptive.advisoryPartitionSizeInBytes"],no:["spark.sql.autoBroadcastJoinThreshold","spark.memory.fraction"]},
{u:5,t:"code",q:"Включи AQE и обработку перекоса в джойнах",x:`spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.adaptive.⟦skewJoin⟧.enabled", "true")`},
{u:5,t:"code",q:"Задай целевой размер партиции после шаффла 256 МБ",x:`spark.conf.set("spark.sql.adaptive.⟦advisoryPartitionSizeInBytes⟧", "256m")`},
{u:4,t:"code",q:"Перезаписывать только партиции из данных, а не всю таблицу",x:`spark.conf.set("spark.sql.sources.partitionOverwriteMode", "⟦dynamic⟧")
df.write.mode("overwrite").insertInto("dl.card_transactions")`},
{u:4,t:"code",q:"Отключи автоматический broadcast join",x:`spark.conf.set("spark.sql.autoBroadcastJoinThreshold", "⟦-1⟧")`},
{u:4,t:"code",q:"Ресурсы джобы в spark-submit",x:`spark-submit \\
  --conf spark.executor.instances=4 \\
  --conf spark.executor.⟦cores⟧=2 \\
  --conf spark.executor.memory=8g \\
  --conf spark.sql.shuffle.partitions=400 \\
  jobs/fct_orders.py --date 2026-10-12`},

// ================= Spark: функции и API =================
{u:4,t:"def",term:"Window.partitionBy().orderBy()",d:"Описание окна для оконных функций: группа строк и порядок внутри неё"},
{u:4,t:"def",term:"F.row_number()",d:"Порядковый номер строки в окне без повторов; основа дедупа и «последней записи»"},
{u:4,t:"def",term:"F.dense_rank()",d:"Ранг в окне без пропусков: одинаковые значения получают один ранг, следующий — +1"},
{u:4,t:"def",term:"F.lag()",d:"Значение колонки из предыдущей строки окна"},
{u:4,t:"def",term:"F.max_by()",d:"Значение одной колонки в строке с максимумом другой колонки внутри группы (Spark 3.3+)"},
{u:4,t:"def",term:"F.from_json()",d:"Разбор строки JSON в структуру по заданной схеме; при ошибке возвращает null"},
{u:4,t:"def",term:"F.explode()",d:"Разворачивает массив или map в отдельные строки"},
{u:4,t:"def",term:"F.collect_list()",d:"Агрегат, собирающий значения группы в массив с повторами"},
{u:4,t:"def",term:"F.approx_count_distinct()",d:"Приблизительное число уникальных значений через HyperLogLog++"},
{u:4,t:"def",term:"F.date_trunc()",d:"Обрезает timestamp до единицы: час, день, месяц"},
{u:4,t:"def",term:"F.broadcast()",d:"Подсказка оптимизатору: скопировать DataFrame на все executors для джойна"},
{u:4,t:"def",term:"dropDuplicates()",d:"Удаляет повторы по всем или указанным колонкам, оставляя произвольную из одинаковых"},
{u:4,t:"def",term:"writeTo().overwritePartitions()",d:"API DataFrameWriterV2: динамическая перезапись затронутых партиций таблицы Iceberg"},
{u:4,t:"def",term:"persist(StorageLevel)",d:"Кэширование DataFrame с явным уровнем хранения: память, диск, сериализация"},
{u:4,t:"type",q:"Какая оконная функция даёт номер строки без повторов?",a:["row_number","row_number()","F.row_number()"]},
{u:4,t:"type",q:"Какая функция берёт значение из предыдущей строки окна?",a:["lag","F.lag","lag()"]},
{u:4,t:"type",q:"Как разобрать JSON-строку в структуру по схеме?",a:["from_json","F.from_json"]},
{u:4,t:"type",q:"Какая функция разворачивает массив в строки?",a:["explode","F.explode"]},
{u:4,t:"type",q:"Метод, который снимает DataFrame из кэша?",a:["unpersist","unpersist()"]},
{u:4,t:"mc",q:"Чем rank отличается от dense_rank?",ok:"rank оставляет пропуски после одинаковых значений, dense_rank — нет",no:["rank не допускает одинаковых значений","Это одно и то же"]},
{u:4,t:"mc",q:"Чем dropDuplicates([\"event_id\"]) хуже row_number для дедупа?",ok:"Не управляет тем, какая из копий останется",no:["Не работает с несколькими колонками","Не вызывает шаффл"]},
{u:4,t:"code",q:"Дедуп: оставить первое событие по offset",x:`w = Window.partitionBy("event_id").orderBy(F.col("kafka_offset").asc())
deduped = (events.withColumn("rn", F.⟦row_number⟧().over(w))
                 .filter("rn = 1").drop("rn"))`},
{u:4,t:"code",q:"Последний статус заказа одной агрегацией",x:`state = events.groupBy("order_id").agg(
    F.⟦max_by⟧("status", "event_ts").alias("final_status"))`},
{u:4,t:"code",q:"Нарастающий итог по дням",x:`w = (Window.partitionBy("store_id").orderBy("event_date")
       .rowsBetween(Window.⟦unboundedPreceding⟧, Window.currentRow))
df = df.withColumn("gmv_cum", F.sum("gmv").over(w))`},
{u:4,t:"code",q:"Джойн со справочником без шаффла большой стороны",x:`orders.join(F.⟦broadcast⟧(stores), "store_id", "left")`},
{u:4,t:"code",q:"Запись Parquet с партициями по дате",x:`(df.write.mode("overwrite")
   .⟦partitionBy⟧("event_date")
   .parquet("s3a://bucket/orders"))`},
{u:4,t:"code",q:"Перезапись своей партиции в таблице Iceberg",x:`snapshot.writeTo("lake.history.stock_daily").⟦overwritePartitions⟧()`},
{u:4,t:"code",q:"Посмотреть физический план",x:`df.⟦explain⟧("formatted")`},
{u:4,t:"ord",code:true,q:"Собери дедуп через окно",s:[`w = Window.partitionBy("event_id").orderBy("kafka_offset")`,`df = df.withColumn("rn", F.row_number().over(w))`,`df = df.filter(F.col("rn") == 1)`,`df = df.drop("rn")`]},
{u:4,t:"write",q:"Напиши на PySpark: оставить по каждому order_id последнее событие по event_ts (окно + row_number).",need:["Window.partitionBy(order_id)","orderBy(","desc","row_number()","over(","filter|where"],sol:`from pyspark.sql import Window, functions as F

w = Window.partitionBy("order_id").orderBy(F.col("event_ts").desc())
last = (events.withColumn("rn", F.row_number().over(w))
              .filter("rn = 1")
              .drop("rn"))`},
{u:4,t:"write",q:"Напиши на PySpark джойн событий со справочником stores (маленький) через broadcast и группировку заказов по городу.",need:["broadcast(","join(","groupBy(","count|agg("],sol:`from pyspark.sql import functions as F

by_city = (orders.join(F.broadcast(stores), "store_id")
                 .groupBy("city")
                 .agg(F.count("*").alias("orders")))`},

// ================= Kafka и Spark Streaming =================
{u:19,t:"def",term:"acks",d:"Сколько подтверждений ждёт продюсер: 0 — никаких, 1 — от лидера, all — от всех синхронных реплик"},
{u:19,t:"def",term:"enable.idempotence",d:"Продюсер нумерует сообщения, и брокер отбрасывает повторы от ретраев"},
{u:19,t:"def",term:"linger.ms",d:"Сколько продюсер ждёт, чтобы собрать сообщения в пачку перед отправкой"},
{u:19,t:"def",term:"batch.size",d:"Максимальный размер пачки продюсера в байтах для одной партиции, по умолчанию 16 КБ"},
{u:19,t:"def",term:"compression.type",d:"Сжатие пачек продюсера: none, gzip, snappy, lz4, zstd"},
{u:19,t:"def",term:"max.in.flight.requests.per.connection",d:"Сколько неподтверждённых запросов продюсер держит в полёте; с идемпотентностью до 5 без потери порядка"},
{u:19,t:"def",term:"auto.offset.reset",d:"Откуда читать, если у группы нет сохранённого offset: earliest или latest"},
{u:19,t:"def",term:"enable.auto.commit",d:"Потребитель сам периодически коммитит offsets"},
{u:19,t:"def",term:"isolation.level",d:"read_committed — потребитель не видит сообщения незакоммиченных транзакций"},
{u:19,t:"def",term:"retention.ms",d:"Сколько топик хранит сообщения до удаления"},
{u:19,t:"def",term:"cleanup.policy",d:"delete — удалять по сроку и размеру; compact — хранить последнее значение по ключу"},
{u:19,t:"def",term:"min.insync.replicas",d:"Минимум синхронных реплик, при котором запись с acks=all принимается"},
{u:19,t:"def",term:"replication.factor",d:"Сколько копий каждой партиции хранит кластер"},
{u:3,t:"def",term:"startingOffsets",d:"Опция источника Kafka в Spark: откуда читать при первом запуске без checkpoint — earliest, latest или JSON"},
{u:3,t:"def",term:"subscribe",d:"Опция источника Kafka в Spark: список топиков через запятую"},
{u:3,t:"def",term:"kafka.bootstrap.servers",d:"Адреса брокеров для источника Kafka в Spark"},
{u:3,t:"def",term:"failOnDataLoss",d:"Падать, если нужные offsets уже удалены по сроку хранения"},
{u:3,t:"def",term:"trigger(availableNow=True)",d:"Обработать всё накопленное несколькими батчами и остановиться"},
{u:3,t:"def",term:"withWatermark()",d:"Задаёт колонку времени события и допустимое опоздание для операций с состоянием"},
{u:3,t:"def",term:"awaitAnyTermination()",d:"Держит приложение, пока не завершится любой из запущенных стриминговых запросов"},
{u:19,t:"type",q:"Какие значения бывают у acks?",a:["0, 1, all","0 1 all","0,1,all"]},
{u:19,t:"type",q:"Какое значение cleanup.policy хранит последнее значение по ключу?",a:["compact"]},
{u:19,t:"type",q:"Опция потребителя, задающая откуда читать без сохранённого offset?",a:["auto.offset.reset"]},
{u:19,t:"type",q:"Какая утилита создаёт топик из консоли?",a:["kafka-topics.sh","kafka-topics"]},
{u:3,t:"type",q:"Какие колонки отдаёт источник Kafka в Spark, кроме key и value? Назови одну, по которой видно позицию.",a:["offset","partition"]},
{u:3,t:"type",q:"Какой тип у колонки value в источнике Kafka?",a:["binary","bytes"]},
{u:19,t:"mc",q:"acks=all и min.insync.replicas=2 при replication.factor=3. Упал один брокер. Что с записью?",ok:"Продолжается: две синхронные реплики остались",no:["Останавливается до восстановления брокера","Сообщения теряются"]},
{u:19,t:"mc",q:"Потребитель новой группы с auto.offset.reset=latest. Что прочитает?",ok:"Только сообщения, пришедшие после подключения",no:["Все сообщения с начала топика","Ничего, пока не задан offset"]},
{u:3,t:"mc",q:"Что делает startingOffsets при рестарте стрима с существующим checkpoint?",ok:"Ничего: offsets берутся из checkpoint",no:["Перечитывает топик с начала","Начинает с конца топика"]},
{u:19,t:"multi",q:"Настройки надёжного продюсера",ok:["acks=all","enable.idempotence=true","retries > 0"],no:["acks=0","enable.auto.commit=true"]},
{u:19,t:"multi",q:"Какие настройки относятся к топику, а не к клиенту?",ok:["retention.ms","cleanup.policy","min.insync.replicas"],no:["linger.ms","auto.offset.reset","group.id"]},
{u:19,t:"code",q:"Создай топик заказов",x:`kafka-topics.sh --bootstrap-server kafka:9092 --create \\
  --topic orders.v1 --partitions 12 --⟦replication-factor⟧ 3 \\
  --config retention.ms=604800000 --config min.insync.replicas=2`},
{u:19,t:"code",q:"Компактируемый топик текущих остатков",x:`kafka-topics.sh --bootstrap-server kafka:9092 --create \\
  --topic stock.state.v1 --partitions 24 --replication-factor 3 \\
  --config cleanup.policy=⟦compact⟧`},
{u:19,t:"code",q:"Надёжный продюсер",x:`producer = Producer({
    "bootstrap.servers": "kafka:9092",
    "acks": "⟦all⟧",
    "enable.idempotence": True,
    "linger.ms": 20,
    "compression.type": "lz4",
})`},
{u:3,t:"code",q:"Чтение топика в Spark",x:`raw = (spark.readStream.format("kafka")
       .option("kafka.bootstrap.servers", "kafka:9092")
       .option("⟦subscribe⟧", "orders.v1")
       .option("startingOffsets", "earliest")
       .option("maxOffsetsPerTrigger", 200000)
       .load())`},
{u:3,t:"code",q:"Разбор value из Kafka",x:`events = raw.select(
    F.from_json(F.col("value").cast("⟦string⟧"), schema).alias("e"),
    "partition", "offset")`},
{u:3,t:"code",q:"Запись стрима в Iceberg",x:`(events.writeStream.format("iceberg")
    .outputMode("append")
    .option("⟦checkpointLocation⟧", "s3a://dp-checkpoints/orders_raw")
    .trigger(processingTime="1 minute")
    .toTable("lake.raw.orders_events"))`},
{u:3,t:"code",q:"Запуск стрима раз в минуту",x:`query = (df.writeStream
    .trigger(⟦processingTime⟧="1 minute")
    .foreachBatch(to_clickhouse)
    .start())`},
{u:3,t:"code",q:"Запись каждого батча в ClickHouse",x:`def to_clickhouse(batch_df, ⟦batch_id⟧):
    batch_df.write.format("jdbc").option("dbtable", "order_events").mode("append").save()

events.writeStream.foreachBatch(to_clickhouse).start()`},
{u:3,t:"code",q:"Дедуп в стриме",x:`deduped = (events.⟦withWatermark⟧("event_ts", "2 hours")
                 .dropDuplicatesWithinWatermark(["event_id"]))`},
{u:3,t:"code",q:"Окна по 5 минут в стриме",x:`counts = (events.withWatermark("event_ts", "10 minutes")
    .groupBy(F.⟦window⟧("event_ts", "5 minutes"), "store_id")
    .count())`},
{u:3,t:"ord",code:true,q:"Собери чтение Kafka в Spark",s:[`raw = (spark.readStream.format("kafka")`,`.option("kafka.bootstrap.servers", "kafka:9092")`,`.option("subscribe", "orders.v1")`,`.option("startingOffsets", "earliest")`,`.load())`]},
{u:3,t:"write",q:"Напиши стрим: читать топик orders.v1 из Kafka, разобрать value по schema и писать в Iceberg-таблицу lake.raw.orders_events раз в минуту с checkpoint.",need:["readStream","format(kafka)","subscribe","from_json","cast(string)","writeStream","checkpointLocation","trigger(processingTime","toTable|start("],sol:`raw = (spark.readStream.format("kafka")
       .option("kafka.bootstrap.servers", "kafka:9092")
       .option("subscribe", "orders.v1")
       .option("startingOffsets", "earliest")
       .load())

events = (raw.select(F.from_json(F.col("value").cast("string"), schema).alias("e"))
             .select("e.*"))

(events.writeStream.format("iceberg")
    .outputMode("append")
    .option("checkpointLocation", "s3a://dp-checkpoints/orders_raw")
    .trigger(processingTime="1 minute")
    .toTable("lake.raw.orders_events"))`},

// ================= Iceberg и Trino =================
{u:6,t:"def",term:"format-version",d:"Версия спецификации таблицы Iceberg; v2 нужна для построчных изменений"},
{u:6,t:"def",term:"write.target-file-size-bytes",d:"Целевой размер файлов данных при записи Iceberg, по умолчанию 512 МБ"},
{u:6,t:"def",term:"write.distribution-mode",d:"Как перераспределять данные перед записью: none, hash по партициям, range"},
{u:6,t:"def",term:"write.merge.mode",d:"copy-on-write или merge-on-read для MERGE INTO"},
{u:6,t:"def",term:"write.parquet.compression-codec",d:"Кодек сжатия Parquet в Iceberg, в новых версиях по умолчанию zstd"},
{u:6,t:"def",term:"rewrite_manifests",d:"Процедура Iceberg, уплотняющая манифесты для быстрого планирования запросов"},
{u:6,t:"def",term:"remove_orphan_files",d:"Процедура Iceberg, удаляющая файлы, на которые не ссылается ни один снапшот"},
{u:6,t:"def",term:"rollback_to_snapshot",d:"Процедура Iceberg, возвращающая таблицу к прошлому снапшоту"},
{u:6,t:"def",term:"IcebergSparkSessionExtensions",d:"Расширения Spark SQL для Iceberg: MERGE INTO, CALL-процедуры, ALTER для партиций"},
{u:6,t:"def",term:"EXPLAIN ANALYZE",d:"В Trino: выполнить запрос и показать план с фактическим числом строк и временем"},
{u:6,t:"def",term:"SHOW CREATE TABLE",d:"Показывает DDL таблицы, в том числе партиционирование"},
{u:6,t:"def",term:"query_max_execution_time",d:"Свойство сессии Trino: максимальное время выполнения запроса"},
{u:6,t:"type",q:"Каким ключевым словом в Spark вызывают процедуру Iceberg?",a:["CALL"]},
{u:6,t:"type",q:"Какое расширение включает MERGE INTO для Iceberg в Spark?",a:["IcebergSparkSessionExtensions","org.apache.iceberg.spark.extensions.IcebergSparkSessionExtensions"]},
{u:6,t:"type",q:"Класс каталога Iceberg в Spark?",a:["org.apache.iceberg.spark.SparkCatalog","SparkCatalog"]},
{u:6,t:"type",q:"connector.name для Iceberg в Trino?",a:["iceberg"]},
{u:6,t:"type",q:"Как в Trino обратиться к служебной таблице снапшотов таблицы orders_events?",a:["\"orders_events$snapshots\"","orders_events$snapshots"]},
{u:6,t:"mc",q:"Как в Trino сжать мелкие файлы таблицы Iceberg?",ok:"ALTER TABLE t EXECUTE optimize",no:["OPTIMIZE TABLE t FINAL","VACUUM t"]},
{u:6,t:"mc",q:"Какой синтаксис time travel в Spark SQL?",ok:"SELECT * FROM t TIMESTAMP AS OF '2026-10-12 00:00:00'",no:["SELECT * FROM t AT '2026-10-12'","SELECT * FROM t WHERE _snapshot = '2026-10-12'"]},
{u:6,t:"multi",q:"Служебные таблицы Iceberg",ok:["snapshots","files","partitions","history","manifests"],no:["segments","parts"]},
{u:6,t:"code",q:"Таблица событий Iceberg",x:`CREATE TABLE lake.raw.orders_events (
    event_id STRING, order_id BIGINT, status STRING, event_ts TIMESTAMP
) USING iceberg
PARTITIONED BY (⟦days⟧(event_ts))
TBLPROPERTIES ('format-version' = '2')`},
{u:6,t:"code",q:"Факт заказов в режиме copy-on-write",x:`ALTER TABLE lake.dwh.fct_orders SET TBLPROPERTIES (
  'write.⟦merge⟧.mode' = 'copy-on-write')`},
{u:6,t:"code",q:"Обновление факта",x:`⟦MERGE⟧ INTO lake.dwh.fct_orders t
USING staged_orders s ON t.order_id = s.order_id
WHEN MATCHED AND s.last_event_ts >= t.last_event_ts THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *`},
{u:6,t:"code",q:"Компакция за последние дни",x:`CALL lake.system.⟦rewrite_data_files⟧(
  table => 'raw.orders_events',
  where => "event_ts >= '2026-10-09'")`},
{u:6,t:"code",q:"Очистка старых снапшотов",x:`CALL lake.system.expire_snapshots(
  table => 'raw.orders_events',
  ⟦older_than⟧ => TIMESTAMP '2026-10-06 00:00:00',
  retain_last => 20)`},
{u:6,t:"code",q:"Time travel в Trino",x:`SELECT count(*) FROM iceberg.dwh.fct_orders
FOR ⟦TIMESTAMP⟧ AS OF TIMESTAMP '2026-10-12 00:00:00 UTC'`},
{u:6,t:"code",q:"Каталог Iceberg в Spark",x:`spark.sql.catalog.lake=org.apache.iceberg.spark.⟦SparkCatalog⟧
spark.sql.catalog.lake.type=hive
spark.sql.catalog.lake.uri=thrift://metastore:9083
spark.sql.catalog.lake.warehouse=s3a://dp-lake/warehouse`},
{u:6,t:"code",q:"Каталог Iceberg в Trino",x:`connector.name=iceberg
iceberg.catalog.type=⟦hive_metastore⟧
hive.metastore.uri=thrift://metastore:9083`},
{u:6,t:"write",q:"Напиши DDL таблицы Iceberg для факта заказов: order_id, store_id, final_status, total_amount DECIMAL(12,2), created_at; партиции по дню created_at, format-version 2.",need:["CREATE TABLE","USING iceberg","PARTITIONED BY (days(created_at))","format-version","DECIMAL(12,2)"],sol:`CREATE TABLE lake.dwh.fct_orders (
    order_id      BIGINT,
    store_id      STRING,
    final_status  STRING,
    total_amount  DECIMAL(12, 2),
    created_at    TIMESTAMP
)
USING iceberg
PARTITIONED BY (days(created_at))
TBLPROPERTIES ('format-version' = '2')`},
{u:6,t:"write",q:"Напиши MERGE INTO в факт: обновлять строку, только если новое состояние не старее записанного, новые — вставлять.",need:["MERGE INTO","USING","ON t.order_id = s.order_id|ON s.order_id = t.order_id","WHEN MATCHED AND","last_event_ts","UPDATE SET","WHEN NOT MATCHED THEN INSERT"],sol:`MERGE INTO lake.dwh.fct_orders t
USING staged_orders s
ON t.order_id = s.order_id
WHEN MATCHED AND s.last_event_ts >= t.last_event_ts THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *`},

// ================= ClickHouse =================
{u:7,t:"def",term:"index_granularity",d:"Число строк в грануле MergeTree, по умолчанию 8192"},
{u:7,t:"def",term:"CODEC",d:"Кодек сжатия отдельной колонки: LZ4, ZSTD(n), Delta, DoubleDelta, Gorilla"},
{u:7,t:"def",term:"Delta",d:"Кодек ClickHouse, хранящий разницу соседних значений; хорош для монотонных чисел и времени"},
{u:7,t:"def",term:"Nullable",d:"Модификатор типа, разрешающий NULL; хранит отдельную маску и замедляет запросы"},
{u:7,t:"def",term:"DateTime64(3, 'UTC')",d:"Время с точностью до миллисекунд в заданном часовом поясе"},
{u:7,t:"def",term:"max_memory_usage",d:"Настройка ClickHouse: максимум памяти на один запрос"},
{u:7,t:"def",term:"max_threads",d:"Настройка ClickHouse: сколько потоков выполняет один запрос"},
{u:7,t:"def",term:"max_bytes_before_external_group_by",d:"Порог памяти, после которого GROUP BY сбрасывается на диск"},
{u:7,t:"def",term:"max_bytes_before_external_sort",d:"Порог памяти, после которого ORDER BY сбрасывается на диск"},
{u:7,t:"def",term:"join_algorithm",d:"Настройка алгоритма JOIN: hash, parallel_hash, grace_hash, partial_merge, auto"},
{u:7,t:"def",term:"wait_for_async_insert",d:"Ждать ли клиенту записи асинхронной вставки на диск перед ответом"},
{u:7,t:"def",term:"do_not_merge_across_partitions_select_final",d:"FINAL схлопывает строки только внутри партиции — быстрее, если ключ партиции согласован с ключом"},
{u:7,t:"def",term:"system.parts",d:"Системная таблица с частями таблиц: active, rows, bytes_on_disk, partition"},
{u:7,t:"def",term:"system.query_log",d:"Системная таблица с историей запросов: время, память, прочитанные строки"},
{u:7,t:"def",term:"system.merges",d:"Системная таблица с текущими фоновыми слияниями"},
{u:7,t:"def",term:"system.replication_queue",d:"Системная таблица очереди задач репликации"},
{u:8,t:"def",term:"argMax(x, y)",d:"Значение x в строке с максимальным y"},
{u:8,t:"def",term:"uniq()",d:"Приблизительное число уникальных значений, быстрее uniqExact"},
{u:8,t:"def",term:"quantile(0.9)(x)",d:"Приблизительный 90-й перцентиль; точный — quantileExact"},
{u:8,t:"def",term:"toStartOfInterval()",d:"Округляет время вниз до интервала, например до 5 минут"},
{u:8,t:"def",term:"countIf()",d:"Считает строки, удовлетворяющие условию; комбинатор -If"},
{u:8,t:"def",term:"-State / -Merge",d:"Комбинаторы: -State пишет промежуточное состояние агрегата, -Merge объединяет состояния в результат"},
{u:8,t:"def",term:"groupArray()",d:"Собирает значения группы в массив"},
{u:8,t:"def",term:"arrayJoin()",d:"Разворачивает массив в строки"},
{u:8,t:"def",term:"dateDiff()",d:"Разница между двумя датами в указанной единице: 'minute', 'day'"},
{u:8,t:"def",term:"anyLast()",d:"Последнее встретившееся значение в группе — порядок не гарантирован"},
{u:7,t:"type",q:"Аргумент ReplacingMergeTree, по которому выбирается оставшаяся строка?",a:["версия","ver","колонка версии","version"]},
{u:7,t:"type",q:"Как узнать число активных частей таблицы? (системная таблица)",a:["system.parts"]},
{u:7,t:"type",q:"Где смотреть, сколько памяти съел запрос?",a:["system.query_log","query_log"]},
{u:7,t:"type",q:"Кодек для монотонных timestamp, кроме Delta?",a:["DoubleDelta"]},
{u:7,t:"type",q:"Кодек ClickHouse для чисел с плавающей точкой?",a:["Gorilla"]},
{u:7,t:"type",q:"Какой движок ClickHouse читает топик Kafka?",a:["Kafka"]},
{u:7,t:"type",q:"Командой как принудительно слить части таблицы?",a:["OPTIMIZE TABLE","OPTIMIZE TABLE FINAL","optimize"]},
{u:7,t:"type",q:"Как удалить партицию за сентябрь 2026 при PARTITION BY toYYYYMM? Напиши значение партиции.",a:["202609"]},
{u:8,t:"type",q:"Функция точного числа уникальных значений?",a:["uniqExact"]},
{u:8,t:"type",q:"Функция точного перцентиля?",a:["quantileExact"]},
{u:7,t:"mc",q:"Что вернёт SELECT из ReplacingMergeTree без FINAL сразу после двух вставок одного ключа?",ok:"Возможно обе строки — слияние ещё не прошло",no:["Только последнюю строку","Ошибку дубликата ключа"]},
{u:7,t:"mc",q:"Что правильно для колонки status со значениями из 6 вариантов?",ok:"LowCardinality(String)",no:["Nullable(String)","FixedString(32)"]},
{u:7,t:"mc",q:"Какая настройка включит сброс GROUP BY на диск?",ok:"max_bytes_before_external_group_by",no:["max_threads","index_granularity"]},
{u:7,t:"mc",q:"Что задаёт второй аргумент ReplicatedMergeTree?",ok:"Имя реплики, обычно '{replica}'",no:["Путь таблицы в Keeper","Ключ шардирования"]},
{u:7,t:"multi",q:"Системные таблицы для разбора проблем",ok:["system.parts","system.query_log","system.merges","system.mutations","system.replication_queue"],no:["system.segments","system.snapshots"]},
{u:7,t:"multi",q:"Настройки, ограничивающие ресурсы запроса",ok:["max_memory_usage","max_threads","max_execution_time"],no:["index_granularity","ttl_only_drop_parts"]},
{u:7,t:"code",q:"Таблица событий",x:`CREATE TABLE marts.order_events
(
    event_id String, order_id UInt64,
    store_id LowCardinality(String), status LowCardinality(String),
    event_ts DateTime64(3, 'UTC'), event_date Date, ingested_at DateTime64(3, 'UTC')
)
ENGINE = ⟦ReplacingMergeTree⟧(ingested_at)
PARTITION BY toYYYYMM(event_date)
ORDER BY (event_date, store_id, event_id)
TTL event_date + INTERVAL 90 DAY`},
{u:7,t:"code",q:"Партиции по месяцу",x:`ENGINE = ReplacingMergeTree(updated_at)
PARTITION BY ⟦toYYYYMM⟧(event_date)
ORDER BY (event_date, store_id)`},
{u:7,t:"code",q:"Удаление старых данных",x:`ENGINE = MergeTree
ORDER BY (event_date, store_id)
⟦TTL⟧ event_date + INTERVAL 90 DAY`},
{u:7,t:"code",q:"Реплицированная таблица",x:`ENGINE = ReplicatedReplacingMergeTree(
    '/clickhouse/tables/{shard}/marts/order_events', '⟦{replica}⟧', ingested_at)`},
{u:7,t:"code",q:"Распределённая таблица поверх шардов",x:`CREATE TABLE marts.order_events_all AS marts.order_events
ENGINE = ⟦Distributed⟧(dp_cluster, marts, order_events, cityHash64(order_id))`},
{u:7,t:"code",q:"Сжатие колонки времени",x:`event_ts DateTime64(3, 'UTC') CODEC(⟦DoubleDelta⟧, ZSTD(3))`},
{u:7,t:"code",q:"Skip-индекс для поиска по user_id",x:`ALTER TABLE marts.order_events
  ADD INDEX idx_user user_id TYPE ⟦bloom_filter⟧ GRANULARITY 4`},
{u:7,t:"code",q:"Проекция для поиска по заказу",x:`ALTER TABLE marts.order_events ADD ⟦PROJECTION⟧ p_by_order (SELECT * ORDER BY order_id);
ALTER TABLE marts.order_events MATERIALIZE PROJECTION p_by_order;`},
{u:7,t:"code",q:"Удалить партицию",x:`ALTER TABLE marts.order_events DROP ⟦PARTITION⟧ 202606`},
{u:7,t:"code",q:"Справочник в памяти",x:`SELECT dictGet('marts.dim_stores_dict', '⟦city⟧', store_id) AS city, count()
FROM marts.order_events GROUP BY city`},
{u:7,t:"code",q:"Сколько частей в таблице",x:`SELECT partition, count() AS parts, sum(rows)
FROM system.parts
WHERE table = 'order_events' AND ⟦active⟧
GROUP BY partition`},
{u:7,t:"code",q:"Чтение из Kafka движком ClickHouse",x:`CREATE TABLE raw.orders_queue (...)
ENGINE = Kafka
SETTINGS kafka_broker_list = 'kafka:9092',
         kafka_topic_list = 'orders.v1',
         kafka_group_name = 'ch_orders',
         kafka_format = '⟦JSONEachRow⟧'`},
{u:8,t:"code",q:"Текущий статус заказа",x:`SELECT order_id, ⟦argMax⟧(status, event_ts) AS current_status
FROM marts.order_events
GROUP BY order_id`},
{u:8,t:"code",q:"Материализованное представление в агрегаты",x:`CREATE MATERIALIZED VIEW marts.store_hourly_mv ⟦TO⟧ marts.store_hourly_agg AS
SELECT toStartOfHour(event_ts) AS hour, store_id,
       uniqExactStateIf(order_id, status = 'created') AS orders
FROM marts.order_events
GROUP BY hour, store_id`},
{u:8,t:"code",q:"Чтение агрегатов",x:`SELECT hour, store_id, uniqExact⟦Merge⟧(orders) AS orders
FROM marts.store_hourly_agg
GROUP BY hour, store_id`},
{u:8,t:"code",q:"p90 времени доставки",x:`SELECT store_id,
       ⟦quantile⟧(0.9)(dateDiff('minute', created_at, delivered_at)) AS p90_min
FROM marts.orders_flat GROUP BY store_id`},
{u:8,t:"code",q:"Заказы по 5-минуткам",x:`SELECT ⟦toStartOfInterval⟧(event_ts, INTERVAL 5 MINUTE) AS t, count()
FROM marts.order_events GROUP BY t ORDER BY t`},
{u:8,t:"code",q:"Доля отмен",x:`SELECT store_id, ⟦countIf⟧(status = 'cancelled') / count() AS cancel_share
FROM marts.order_events GROUP BY store_id`},
{u:8,t:"ord",code:true,q:"Собери DDL таблицы ClickHouse",s:["CREATE TABLE marts.orders_daily_by_store","(event_date Date, store_id LowCardinality(String), orders UInt64, updated_at DateTime)","ENGINE = ReplacingMergeTree(updated_at)","PARTITION BY toYYYYMM(event_date)","ORDER BY (event_date, store_id)"]},
{u:7,t:"write",q:"Напиши DDL ClickHouse: таблица событий заказов на ReplacingMergeTree с версией ingested_at, партиции по месяцу event_date, ключ (event_date, store_id, event_id), TTL 90 дней, status — LowCardinality.",need:["CREATE TABLE","ReplacingMergeTree(ingested_at)","PARTITION BY toYYYYMM(event_date)","ORDER BY (event_date, store_id, event_id)","TTL","INTERVAL 90 DAY","LowCardinality(String)"],sol:`CREATE TABLE marts.order_events
(
    event_id     String,
    order_id     UInt64,
    store_id     LowCardinality(String),
    status       LowCardinality(String),
    event_ts     DateTime64(3, 'UTC'),
    event_date   Date,
    ingested_at  DateTime64(3, 'UTC')
)
ENGINE = ReplacingMergeTree(ingested_at)
PARTITION BY toYYYYMM(event_date)
ORDER BY (event_date, store_id, event_id)
TTL event_date + INTERVAL 90 DAY`},
{u:8,t:"write",q:"Напиши материализованное представление: из order_events в таблицу store_hourly_agg (AggregatingMergeTree) — по часу и даркстору число созданных заказов через состояние uniqExact.",need:["CREATE MATERIALIZED VIEW","TO","toStartOfHour","uniqExactState","GROUP BY"],sol:`CREATE MATERIALIZED VIEW marts.store_hourly_mv TO marts.store_hourly_agg AS
SELECT
    toStartOfHour(event_ts)                          AS hour,
    store_id,
    uniqExactStateIf(order_id, status = 'created')   AS orders
FROM marts.order_events
GROUP BY hour, store_id`},
{u:8,t:"write",q:"Напиши запрос: текущий статус каждого заказа за вчера и сегодня из order_events без FINAL.",need:["argMax(status, event_ts)","GROUP BY order_id","event_date"],sol:`SELECT order_id, argMax(status, event_ts) AS current_status
FROM marts.order_events
WHERE event_date >= today() - 1
GROUP BY order_id`},

// ================= Airflow =================
{u:9,t:"def",term:"catchup",d:"Параметр DAG: запускать ли все пропущенные интервалы с start_date"},
{u:9,t:"def",term:"max_active_runs",d:"Сколько запусков одного DAG может идти одновременно"},
{u:9,t:"def",term:"max_active_tasks",d:"Сколько задач одного DAG может выполняться одновременно"},
{u:9,t:"def",term:"default_args",d:"Словарь параметров, которые получают все задачи DAG: owner, retries, retry_delay"},
{u:9,t:"def",term:"retry_exponential_backoff",d:"Увеличивать задержку между ретраями экспоненциально"},
{u:9,t:"def",term:"execution_timeout",d:"Максимальное время выполнения одной задачи; дольше — задача падает"},
{u:9,t:"def",term:"dagrun_timeout",d:"Максимальное время одного запуска DAG"},
{u:9,t:"def",term:"trigger_rule",d:"Условие запуска задачи по статусам предшественников: all_success, all_done, one_failed, none_failed"},
{u:9,t:"def",term:"depends_on_past",d:"Задача стартует, только если её же запуск за прошлый интервал успешен"},
{u:9,t:"def",term:"pool",d:"Ограничение числа одновременно выполняемых задач на общий ресурс, например на ClickHouse"},
{u:9,t:"def",term:"priority_weight",d:"Приоритет задачи в очереди при нехватке слотов"},
{u:9,t:"def",term:"poke_interval",d:"Как часто сенсор проверяет условие"},
{u:9,t:"def",term:"deferrable",d:"Задача освобождает воркер и ждёт события в процессе triggerer"},
{u:9,t:"def",term:"XCom",d:"Механизм передачи небольших значений между задачами через базу метаданных"},
{u:9,t:"def",term:"TaskGroup",d:"Визуальная и логическая группировка задач внутри DAG"},
{u:9,t:"def",term:".expand()",d:"Dynamic task mapping: создать по задаче на каждый элемент списка во время выполнения"},
{u:9,t:"def",term:"{{ data_interval_start }}",d:"Шаблон: начало интервала данных текущего запуска"},
{u:9,t:"def",term:"{{ ds_nodash }}",d:"Шаблон: логическая дата в формате YYYYMMDD"},
{u:9,t:"def",term:"{{ macros.ds_add(ds, n) }}",d:"Шаблон: логическая дата со сдвигом на n дней"},
{u:9,t:"def",term:"{{ dag_run.conf }}",d:"Параметры, переданные при ручном запуске DAG"},
{u:9,t:"type",q:"Формат шаблона {{ ds }}?",a:["YYYY-MM-DD","2026-10-12"]},
{u:9,t:"type",q:"trigger_rule задачи, которая должна выполниться при любом исходе предшественников?",a:["all_done"]},
{u:9,t:"type",q:"trigger_rule по умолчанию?",a:["all_success"]},
{u:9,t:"type",q:"Cron-выражение «каждый день в 02:00»?",a:["0 2 * * *"]},
{u:9,t:"type",q:"Cron-выражение «каждый час в :10»?",a:["10 * * * *"]},
{u:9,t:"type",q:"Команда CLI для ручного запуска DAG с параметрами?",a:["airflow dags trigger","dags trigger"]},
{u:9,t:"type",q:"Команда CLI для очистки (перезапуска) задач за период?",a:["airflow tasks clear","tasks clear"]},
{u:9,t:"type",q:"Команда CLI, показывающая ошибки импорта DAG?",a:["airflow dags list-import-errors","list-import-errors"]},
{u:9,t:"mc",q:"Задача уведомления должна сработать, если хоть одна из предыдущих упала. trigger_rule?",ok:"one_failed",no:["all_failed","all_done"]},
{u:9,t:"mc",q:"Как ограничить параллельные запросы в ClickHouse из всех DAG до 3?",ok:"Pool на 3 слота у этих задач",no:["max_active_runs=3 у каждого DAG","retries=3"]},
{u:9,t:"mc",q:"Как вернуть значение из PythonOperator в XCom?",ok:"Просто return из функции — уйдёт как return_value",no:["print()","Записать в Variable"]},
{u:9,t:"multi",q:"Какие из этого — шаблонные переменные Airflow?",ok:["ds","data_interval_start","logical_date","dag_run","params"],no:["execution_delta","poke_interval"]},
{u:9,t:"multi",q:"Значения trigger_rule",ok:["all_success","all_done","one_failed","none_failed","one_success"],no:["any_success","on_retry"]},
{u:9,t:"code",q:"Ночной DAG",x:`with DAG(
    dag_id="orders_daily",
    schedule="0 2 * * *",
    start_date=datetime(2026, 1, 1),
    ⟦catchup⟧=False,
    max_active_runs=1,
    default_args=default_args,
) as dag:`},
{u:9,t:"code",q:"Ретраи по умолчанию",x:`default_args = {
    "owner": "orders-domain",
    "retries": 3,
    "⟦retry_delay⟧": timedelta(minutes=5),
    "retry_exponential_backoff": True,
}`},
{u:9,t:"code",q:"Сенсор, не держащий слот",x:`PythonSensor(task_id="wait_raw_fresh", python_callable=raw_is_complete,
             poke_interval=300, timeout=3 * 3600, mode="⟦reschedule⟧")`},
{u:9,t:"code",q:"Ждать DAG с другим расписанием",x:`ExternalTaskSensor(task_id="wait_snapshot",
                   external_dag_id="stock_eod_snapshot",
                   ⟦execution_delta⟧=timedelta(hours=2, minutes=30))`},
{u:9,t:"code",q:"Запуск по обновлению данных",x:`with DAG("features_orders_daily",
         schedule=[⟦Dataset⟧("iceberg://lake/dwh/fct_orders")],
         start_date=datetime(2026, 1, 1)) as dag:`},
{u:9,t:"code",q:"Задача-уведомление при любой ошибке",x:`notify = PythonOperator(task_id="notify", python_callable=send_alert,
                        trigger_rule="⟦one_failed⟧")`},
{u:9,t:"code",q:"Дата в аргументе джобы",x:`application_args=["--date", "{{ ⟦ds⟧ }}"]`},
{u:9,t:"code",q:"Задача на каждую дату",x:`run = TriggerDagRunOperator.partial(task_id="run_daily", trigger_dag_id="orders_daily") \\
    .⟦expand⟧(logical_date=dates.output)`},
{u:9,t:"ord",code:true,q:"Собери цепочку задач orders_daily",s:["wait_raw_fresh","build_fct_orders","dq_fct_orders","publish_marts"]},
{u:9,t:"write",q:"Напиши DAG: id orders_daily, каждый день в 02:00, без catchup, один активный запуск, 3 ретрая через 5 минут, две задачи build >> publish.",need:["DAG(","orders_daily","0 2 * * *","catchup=False","max_active_runs=1","retries","retry_delay","timedelta(minutes=5)",">>"],sol:`from datetime import datetime, timedelta
from airflow import DAG
from airflow.operators.bash import BashOperator

default_args = {"retries": 3, "retry_delay": timedelta(minutes=5)}

with DAG(
    dag_id="orders_daily",
    schedule="0 2 * * *",
    start_date=datetime(2026, 1, 1),
    catchup=False,
    max_active_runs=1,
    default_args=default_args,
) as dag:
    build = BashOperator(task_id="build", bash_command="python jobs/fct_orders.py --date {{ ds }}")
    publish = BashOperator(task_id="publish", bash_command="python jobs/publish_marts.py --date {{ ds }}")
    build >> publish`},

// ================= dbt =================
{u:14,t:"def",term:"dbt_project.yml",d:"Главный конфиг проекта: имя, профиль, пути, настройки моделей по папкам"},
{u:14,t:"def",term:"profiles.yml",d:"Подключения к базе по окружениям: target, outputs, host, schema, threads"},
{u:14,t:"def",term:"packages.yml",d:"Список пакетов dbt, например dbt_utils; ставятся командой dbt deps"},
{u:14,t:"def",term:"incremental_strategy",d:"Как инкрементальная модель вливает порцию: append, delete+insert, merge, insert_overwrite, microbatch"},
{u:14,t:"def",term:"on_schema_change",d:"Что делать инкрементальной модели при новых колонках: ignore, fail, append_new_columns, sync_all_columns"},
{u:14,t:"def",term:"pre_hook / post_hook",d:"SQL, выполняемый до или после построения модели"},
{u:14,t:"def",term:"{{ var() }}",d:"Переменная проекта, задаётся в dbt_project.yml или флагом --vars"},
{u:14,t:"def",term:"{{ target.name }}",d:"Имя текущего окружения из profiles.yml, например dev или prod"},
{u:14,t:"def",term:"{{ env_var() }}",d:"Чтение переменной окружения в конфиге или модели"},
{u:14,t:"def",term:"warn_if / error_if",d:"Пороги теста по числу упавших строк, например warn_if: \">0\", error_if: \">10\""},
{u:14,t:"def",term:"dbt deps",d:"Команда установки пакетов из packages.yml"},
{u:14,t:"def",term:"dbt compile",d:"Команда, которая рендерит Jinja в чистый SQL без запуска"},
{u:14,t:"def",term:"dbt docs generate",d:"Строит документацию и граф lineage проекта"},
{u:14,t:"def",term:"dbt run-operation",d:"Запускает макрос как отдельную операцию"},
{u:14,t:"def",term:"distributed_replicated",d:"Настройка dbt-greenplum: копия таблицы на каждом сегменте"},
{u:14,t:"def",term:"partition_spec",d:"Настройка dbt-greenplum: текст секционирования таблицы"},
{u:14,t:"def",term:"hard_deletes",d:"Настройка snapshot: что делать с удалёнными в источнике строками — ignore, invalidate, new_record"},
{u:14,t:"type",q:"Флаг, задающий окружение из profiles.yml?",a:["--target","-t"]},
{u:14,t:"type",q:"Флаг, передающий переменные в запуск?",a:["--vars"]},
{u:14,t:"type",q:"Селектор модели и всех её потомков?",a:["model+","dds_transactions+","+"]},
{u:14,t:"type",q:"Селектор модели, её потомков и всех их предков?",a:["@model","@"]},
{u:14,t:"type",q:"Селектор всех моделей папки models/dds?",a:["path:models/dds"]},
{u:14,t:"type",q:"Селектор изменённых моделей для slim CI?",a:["state:modified","state:modified+"]},
{u:14,t:"type",q:"Команда проверки подключения к базе?",a:["dbt debug"]},
{u:14,t:"type",q:"Где задаётся число параллельных потоков dbt?",a:["threads","profiles.yml"]},
{u:14,t:"mc",q:"Как запустить модели только с тегом cards в проде?",ok:"dbt build --select tag:cards --target prod",no:["dbt run cards --env prod","dbt build --tag cards"]},
{u:14,t:"mc",q:"Что делает dbt build в отличие от dbt run?",ok:"Запускает модели, тесты, снапшоты и сиды в порядке графа",no:["Только компилирует SQL","Только тесты"]},
{u:14,t:"mc",q:"Где в проекте задать materialized: incremental для всей папки dds?",ok:"В dbt_project.yml: models: proj: dds: +materialized: incremental",no:["В profiles.yml","В packages.yml"]},
{u:14,t:"multi",q:"Команды dbt",ok:["dbt run","dbt test","dbt build","dbt snapshot","dbt seed","dbt source freshness","dbt retry"],no:["dbt deploy","dbt migrate"]},
{u:14,t:"multi",q:"Значения incremental_strategy",ok:["append","delete+insert","merge","insert_overwrite","microbatch"],no:["upsert_all","overwrite_table"]},
{u:14,t:"code",q:"Инкрементальная модель на Greenplum",x:`{{ config(
    materialized='incremental',
    incremental_strategy='⟦delete+insert⟧',
    unique_key='transaction_id'
) }}`},
{u:14,t:"code",q:"Фильтр инкремента",x:`select * from {{ ref('dds_transactions') }}
{% if ⟦is_incremental⟧() %}
where operation_date >= (select max(operation_date) - 10 from {{ this }})
{% endif %}`},
{u:14,t:"code",q:"Ссылка на текущую таблицу модели",x:`where loaded_at > (select max(loaded_at) from {{ ⟦this⟧ }})`},
{u:14,t:"code",q:"Ключ распределения модели",x:`{{ config(materialized='table', ⟦distributed_by⟧='account_id') }}`},
{u:14,t:"code",q:"Колоночное хранение",x:`{{ config(materialized='table', appendoptimized=true,
          ⟦orientation⟧='column', compresstype='zstd', compresslevel=1) }}`},
{u:14,t:"code",q:"Статистика после построения",x:`{{ config(post_hook='⟦ANALYZE⟧ {{ this }}') }}`},
{u:14,t:"code",q:"Snapshot стратегии check",x:`{% snapshot client_snapshot %}
{{ config(target_schema='dds', unique_key='client_id',
          strategy='check', ⟦check_cols⟧=['segment', 'city']) }}
select client_id, segment, city from {{ source('crm', 'clients') }}
{% endsnapshot %}`},
{u:14,t:"code",q:"Snapshot стратегии timestamp",x:`{{ config(target_schema='dds', unique_key='contract_id',
          strategy='timestamp', ⟦updated_at⟧='updated_dttm') }}`},
{u:14,t:"code",q:"Тесты колонки",x:`models:
  - name: dds_accounts
    columns:
      - name: account_id
        data_tests: [unique, ⟦not_null⟧]`},
{u:14,t:"code",q:"Ссылочная целостность",x:`      - name: client_sk
        data_tests:
          - ⟦relationships⟧:
              to: ref('dds_clients')
              field: client_sk`},
{u:14,t:"code",q:"Порог предупреждения теста",x:`        data_tests:
          - not_null:
              config:
                severity: error
                ⟦warn_if⟧: ">0"
                error_if: ">10"`},
{u:14,t:"code",q:"Свежесть источника",x:`sources:
  - name: crm
    schema: stg_crm
    ⟦loaded_at_field⟧: load_dttm
    freshness:
      error_after: {count: 24, period: hour}`},
{u:14,t:"code",q:"Пакет dbt_utils",x:`packages:
  - package: dbt-labs/⟦dbt_utils⟧
    version: [">=1.1.0", "<2.0.0"]`},
{u:14,t:"code",q:"Slim CI",x:`dbt build --select ⟦state:modified+⟧ --defer --state ./prod_artifacts --target ci`},
{u:14,t:"code",q:"Переменная периода",x:`dbt build --select mart_branch_turnover --⟦vars⟧ '{"date_from": "2026-09-01", "date_to": "2026-09-30"}'`},
{u:14,t:"ord",code:true,q:"Собери инкрементальную модель",s:["{{ config(materialized='incremental', incremental_strategy='delete+insert', unique_key='transaction_id') }}","select * from {{ ref('stg_card_transactions') }}","{% if is_incremental() %}","where operation_date >= (select max(operation_date) - 10 from {{ this }})","{% endif %}"]},
{u:14,t:"write",q:"Напиши dbt-модель: инкрементальная, delete+insert по transaction_id, распределение по account_id, читает ref('stg_card_transactions'), в инкременте — последние 10 дней от максимума в таблице.",need:["materialized=incremental","incremental_strategy=delete+insert","unique_key=transaction_id","distributed_by=account_id","ref(stg_card_transactions)","is_incremental()","{{this}}","endif"],sol:`{{ config(
    materialized='incremental',
    incremental_strategy='delete+insert',
    unique_key='transaction_id',
    distributed_by='account_id'
) }}

select *
from {{ ref('stg_card_transactions') }}
{% if is_incremental() %}
where operation_date >= (select max(operation_date) - 10 from {{ this }})
{% endif %}`},
{u:14,t:"write",q:"Напиши dbt snapshot клиентов CRM: ключ client_id, стратегия check по segment и city, схема dds, источник source('crm', 'clients').",need:["{% snapshot","target_schema=dds","unique_key=client_id","strategy=check","check_cols=","segment","source(crm,clients)","endsnapshot"],sol:`{% snapshot client_snapshot %}
{{ config(
    target_schema='dds',
    unique_key='client_id',
    strategy='check',
    check_cols=['segment', 'city']
) }}
select client_id, segment, city
from {{ source('crm', 'clients') }}
{% endsnapshot %}`},
{u:14,t:"write",q:"Напиши schema.yml: модель dds_accounts, account_id — unique и not_null, status — accepted_values (open, closed).",need:["models:","name: dds_accounts|name:dds_accounts","unique","not_null","accepted_values","values:","open","closed"],sol:`version: 2
models:
  - name: dds_accounts
    columns:
      - name: account_id
        data_tests: [unique, not_null]
      - name: status
        data_tests:
          - accepted_values:
              values: ['open', 'closed']`},

// ================= Greenplum: дистрибуция и хранение =================
{u:15,t:"def",term:"DISTRIBUTED BY",d:"Строки раскладываются по сегментам по хэшу указанных колонок"},
{u:15,t:"def",term:"DISTRIBUTED RANDOMLY",d:"Строки раскладываются по сегментам случайно, равномерно, без локальных джойнов"},
{u:15,t:"def",term:"DISTRIBUTED REPLICATED",d:"Полная копия таблицы на каждом сегменте — для маленьких справочников (Greenplum 6+)"},
{u:15,t:"def",term:"appendonly=true",d:"Append-optimized хранение для больших таблиц, в которые в основном пишут пачками; синоним — appendoptimized=true"},
{u:15,t:"def",term:"orientation=column",d:"Колоночное хранение append-optimized таблицы"},
{u:15,t:"def",term:"compresstype",d:"Тип сжатия AO-таблицы: zlib, zstd, rle_type для колонок"},
{u:15,t:"def",term:"compresslevel",d:"Уровень сжатия AO-таблицы"},
{u:15,t:"def",term:"Heap-таблица",d:"Хранение по умолчанию, как в PostgreSQL: для маленьких и часто обновляемых таблиц",alt:["heap"]},
{u:15,t:"def",term:"gp_segment_id",d:"Скрытая колонка: номер сегмента, на котором лежит строка"},
{u:15,t:"def",term:"gp_toolkit.gp_skew_coefficients",d:"Представление с коэффициентом перекоса распределения таблиц"},
{u:15,t:"def",term:"optimizer",d:"Параметр выбора оптимизатора: on — GPORCA, off — планировщик PostgreSQL"},
{u:15,t:"def",term:"statement_mem",d:"Память на один запрос на сегменте; при нехватке — spill в workfiles"},
{u:15,t:"def",term:"Resource group",d:"Ограничение параллельности, CPU и памяти для группы пользователей",alt:["ресурсная группа"]},
{u:15,t:"def",term:"gpfdist",d:"Сервер раздачи файлов для параллельной загрузки во внешние таблицы Greenplum"},
{u:15,t:"def",term:"PROFILE=jdbc",d:"Профиль PXF для чтения внешних баз по JDBC: Oracle, MS SQL, PostgreSQL"},
{u:15,t:"def",term:"ANALYZE ROOTPARTITION",d:"Сбор статистики только по корневой партиции секционированной таблицы для GPORCA"},
{u:15,t:"def",term:"DEFAULT PARTITION",d:"Партиция для строк, не попавших ни в один диапазон"},
{u:15,t:"type",q:"Как распределить маленький справочник филиалов?",a:["DISTRIBUTED REPLICATED","replicated"]},
{u:15,t:"type",q:"Опция таблицы для колоночного хранения?",a:["orientation=column","orientation = column"]},
{u:15,t:"type",q:"Колонка, показывающая сегмент строки?",a:["gp_segment_id"]},
{u:15,t:"type",q:"Представление gp_toolkit с коэффициентом перекоса?",a:["gp_skew_coefficients","gp_toolkit.gp_skew_coefficients"]},
{u:15,t:"type",q:"Команда смены ключа распределения существующей таблицы? (начало)",a:["ALTER TABLE SET DISTRIBUTED BY","ALTER TABLE ... SET DISTRIBUTED BY","SET DISTRIBUTED BY"]},
{u:15,t:"type",q:"Параметр, переключающий GPORCA и планировщик PostgreSQL?",a:["optimizer"]},
{u:15,t:"type",q:"Профиль PXF для чтения Hive-таблицы в Parquet?",a:["hive:parquet","hive"]},
{u:15,t:"type",q:"FORMATTER для чтения через PXF?",a:["pxfwritable_import"]},
{u:15,t:"mc",q:"Что выбрать ключом распределения таблицы транзакций?",ok:"account_id — ключ частого джойна со счетами, высокая кардинальность",no:["operation_date — по нему фильтруют","branch_id — по нему группируют отчёты"]},
{u:15,t:"mc",q:"Таблица без DISTRIBUTED BY и без первичного ключа. Как её распределит Greenplum?",ok:"По первой колонке подходящего типа",no:["Случайно","Реплицирует на все сегменты"]},
{u:15,t:"mc",q:"CREATE TABLE AS SELECT без DISTRIBUTED BY — чем рискуешь?",ok:"Greenplum сам выберет ключ, возможно неудачный",no:["Таблица не создастся","Таблица будет heap без сжатия и только"]},
{u:15,t:"mc",q:"Какое хранение для таблицы фактов на миллиарды строк, которую грузят пачками?",ok:"appendonly, orientation=column, сжатие zstd",no:["heap без сжатия","appendonly, orientation=row без сжатия"]},
{u:15,t:"mc",q:"После большой загрузки в план попал Broadcast Motion огромной таблицы. Первое действие?",ok:"ANALYZE таблицы",no:["VACUUM FULL","Сменить ключ распределения на RANDOMLY"]},
{u:15,t:"multi",q:"Плохие ключи распределения",ok:["Дата операции","Статус","Филиал","Булев флаг"],no:["account_id","transaction_id"]},
{u:15,t:"multi",q:"Условия colocated join",ok:["Обе таблицы распределены по ключу джойна","Типы колонок ключа совпадают","Джойн по всему ключу распределения"],no:["Обе таблицы партиционированы по дате","Обе таблицы колоночные"]},
{u:15,t:"multi",q:"Как проверить перекос распределения?",ok:["count(*) по gp_segment_id","gp_toolkit.gp_skew_coefficients","Топ значений кандидата в ключ"],no:["system.parts","EXPLAIN без ANALYZE"]},
{u:15,t:"code",q:"Таблица фактов",x:`CREATE TABLE dds.transactions (...)
WITH (appendonly=true, orientation=column, compresstype=zstd, compresslevel=1)
⟦DISTRIBUTED BY⟧ (account_id)`},
{u:15,t:"code",q:"Справочник филиалов",x:`CREATE TABLE dds.dim_branch (branch_id int, name text)
DISTRIBUTED ⟦REPLICATED⟧`},
{u:15,t:"code",q:"Партиции по месяцам",x:`PARTITION BY RANGE (operation_date)
( START (date '2026-01-01') INCLUSIVE
  END (date '2027-01-01') EXCLUSIVE
  ⟦EVERY⟧ (INTERVAL '1 month'),
  DEFAULT PARTITION other )`},
{u:15,t:"code",q:"Проверка перекоса",x:`SELECT ⟦gp_segment_id⟧, count(*)
FROM dds.transactions
GROUP BY 1 ORDER BY 2 DESC`},
{u:15,t:"code",q:"Смена ключа распределения",x:`ALTER TABLE dds.transactions SET ⟦DISTRIBUTED BY⟧ (account_id, transaction_id)`},
{u:15,t:"code",q:"Подмена партиции",x:`ALTER TABLE dds.transactions
  ⟦EXCHANGE PARTITION⟧ FOR (DATE '2026-09-01') WITH TABLE stage.transactions_2026_09`},
{u:15,t:"code",q:"Статистика после загрузки",x:`⟦ANALYZE⟧ dds.transactions`},
{u:15,t:"code",q:"Внешняя таблица PXF к Oracle",x:`CREATE EXTERNAL TABLE ext_abs.accounts (account_id numeric, client_id numeric, open_date date)
LOCATION ('pxf://ABS.ACCOUNTS?PROFILE=⟦jdbc⟧&SERVER=abs_oracle')
FORMAT 'CUSTOM' (FORMATTER='pxfwritable_import')`},
{u:15,t:"code",q:"Внешняя таблица к Hive",x:`CREATE EXTERNAL TABLE ext_card.transactions (...)
LOCATION ('pxf://dl.card_transactions?PROFILE=⟦hive⟧')
FORMAT 'CUSTOM' (FORMATTER='pxfwritable_import')`},
{u:15,t:"code",q:"Параллельное чтение Oracle через PXF",x:`LOCATION ('pxf://ABS.POSTINGS?PROFILE=jdbc&SERVER=abs_oracle&⟦PARTITION_BY⟧=posting_date:date&RANGE=2026-01-01:2026-12-31&INTERVAL=1:month')`},
{u:15,t:"code",q:"Загрузка файлов через gpfdist",x:`CREATE EXTERNAL TABLE ext.osv (...)
LOCATION ('⟦gpfdist⟧://etl-host:8081/osv/*.csv')
FORMAT 'CSV' (HEADER)`},
{u:15,t:"code",q:"Включить GPORCA в сессии",x:`SET ⟦optimizer⟧ = on;`},
{u:15,t:"ord",code:true,q:"Собери DDL таблицы фактов Greenplum",s:["CREATE TABLE dds.transactions (transaction_id bigint, account_id bigint, operation_date date, amount numeric(18,2))","WITH (appendonly=true, orientation=column, compresstype=zstd)","DISTRIBUTED BY (account_id)","PARTITION BY RANGE (operation_date)","(START (date '2026-01-01') END (date '2027-01-01') EVERY (INTERVAL '1 month'))"]},
{u:15,t:"write",q:"Напиши DDL Greenplum: таблица dds.transactions (transaction_id, account_id, operation_date, amount), колоночная AO со сжатием zstd, распределение по account_id, партиции по месяцам 2026 года.",need:["CREATE TABLE","appendonly=true|appendoptimized=true","orientation=column","compresstype=zstd","DISTRIBUTED BY (account_id)","PARTITION BY RANGE (operation_date)","EVERY (INTERVAL '1 month')|EVERY(INTERVAL1month)"],sol:`CREATE TABLE dds.transactions (
    transaction_id  bigint,
    account_id      bigint,
    operation_date  date,
    amount          numeric(18, 2)
)
WITH (appendonly=true, orientation=column, compresstype=zstd, compresslevel=1)
DISTRIBUTED BY (account_id)
PARTITION BY RANGE (operation_date)
( START (date '2026-01-01') INCLUSIVE
  END   (date '2027-01-01') EXCLUSIVE
  EVERY (INTERVAL '1 month') )`},
{u:15,t:"write",q:"Напиши запрос проверки перекоса таблицы dds.transactions по сегментам.",need:["gp_segment_id","count(*)","FROM dds.transactions","GROUP BY"],sol:`SELECT gp_segment_id, count(*) AS rows
FROM dds.transactions
GROUP BY gp_segment_id
ORDER BY rows DESC;`},
{u:15,t:"write",q:"Напиши внешнюю таблицу PXF к таблице CRM.CLIENTS в MS SQL (сервер crm_mssql) и загрузку изменений в stg_crm.clients по updated_at.",need:["CREATE EXTERNAL TABLE","pxf://","PROFILE=jdbc","SERVER=crm_mssql","pxfwritable_import","INSERT INTO stg_crm.clients","updated_at"],sol:`CREATE EXTERNAL TABLE ext_crm.clients (
    client_id varchar(32), segment varchar(32), city varchar(64), updated_at timestamp
)
LOCATION ('pxf://CRM.CLIENTS?PROFILE=jdbc&SERVER=crm_mssql')
FORMAT 'CUSTOM' (FORMATTER='pxfwritable_import');

INSERT INTO stg_crm.clients
SELECT c.*, now() AS load_dttm
FROM ext_crm.clients c
WHERE c.updated_at > :last_watermark - interval '1 hour';`},
{u:15,t:"write",q:"Напиши проверку SCD2: найти ключи с пересекающимися интервалами в dds.client_hist (valid_from, valid_to).",need:["lag(valid_to)","OVER (PARTITION BY client_sk ORDER BY valid_from)|OVER(PARTITIONBYclient_skORDERBYvalid_from)","valid_from <= prev_to|valid_from<prev_to|valid_from<=prev_to"],sol:`SELECT client_sk
FROM (
    SELECT client_sk, valid_from,
           lag(valid_to) OVER (PARTITION BY client_sk ORDER BY valid_from) AS prev_to
    FROM dds.client_hist
) x
WHERE valid_from <= prev_to;`},
{u:15,t:"write",q:"Напиши SCD2 без MERGE: закрыть текущие версии с изменившимся hash_diff и вставить новые версии из src.",need:["UPDATE","SET valid_to","is_current = false|is_current=false","hash_diff <>|hash_diff!=","INSERT INTO","LEFT JOIN","IS NULL"],sol:`UPDATE dds.client_hist t
SET valid_to = s.eff_date - 1, is_current = false
FROM src s
WHERE t.client_sk = s.client_sk AND t.is_current AND t.hash_diff <> s.hash_diff;

INSERT INTO dds.client_hist (client_sk, segment, city, hash_diff, valid_from, valid_to, is_current)
SELECT s.client_sk, s.segment, s.city, s.hash_diff, s.eff_date, '9999-12-31', true
FROM src s
LEFT JOIN dds.client_hist t ON t.client_sk = s.client_sk AND t.is_current
WHERE t.client_sk IS NULL;`},

// ================= SQL: базовые запросы =================
{u:17,t:"def",term:"ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW",d:"Рамка окна от первой строки до текущей — для нарастающего итога"},
{u:17,t:"def",term:"ON CONFLICT DO UPDATE",d:"Upsert в PostgreSQL: при конфликте ключа обновить существующую строку значениями из EXCLUDED"},
{u:17,t:"def",term:"DISTINCT ON",d:"PostgreSQL: оставить одну строку на значение выражения — первую по ORDER BY"},
{u:17,t:"def",term:"COALESCE",d:"Возвращает первое не-NULL значение из списка"},
{u:17,t:"def",term:"NULLIF",d:"Возвращает NULL, если два аргумента равны; спасает от деления на ноль"},
{u:17,t:"type",q:"Как в PostgreSQL обратиться к вставляемым значениям в ON CONFLICT DO UPDATE?",a:["EXCLUDED"]},
{u:17,t:"type",q:"Функция, защищающая от деления на ноль в знаменателе?",a:["NULLIF"]},
{u:17,t:"code",q:"Дедуп SQL",x:`SELECT * FROM (
    SELECT *, ⟦ROW_NUMBER⟧() OVER (PARTITION BY event_id ORDER BY kafka_offset) AS rn
    FROM raw.orders_events
) t WHERE rn = 1`},
{u:17,t:"code",q:"Нарастающий итог",x:`SELECT event_date, gmv,
       SUM(gmv) OVER (ORDER BY event_date ⟦ROWS⟧ BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS gmv_cum
FROM daily_gmv`},
{u:17,t:"code",q:"Upsert в PostgreSQL",x:`INSERT INTO meta.watermarks (source, last_ts) VALUES ('crm', now())
ON CONFLICT (source) DO UPDATE SET last_ts = ⟦EXCLUDED⟧.last_ts`},
{u:17,t:"code",q:"Доля отмен без деления на ноль",x:`SELECT store_id, cancelled::numeric / ⟦NULLIF⟧(orders, 0) AS cancel_share FROM daily`},
{u:17,t:"write",q:"Напиши SQL: для каждого заказа последнее событие из raw.orders_events по event_ts (оконная функция).",need:["ROW_NUMBER()","OVER","PARTITION BY order_id","ORDER BY event_ts DESC","rn = 1|rn=1"],sol:`SELECT *
FROM (
    SELECT e.*,
           ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY event_ts DESC) AS rn
    FROM raw.orders_events e
) t
WHERE rn = 1;`},
{u:17,t:"write",q:"Напиши SQL: GMV по дням и нарастающий итог GMV по месяцу (сброс в начале месяца).",need:["SUM(","OVER","PARTITION BY","date_trunc|month","ORDER BY"],sol:`SELECT d, gmv,
       SUM(gmv) OVER (PARTITION BY date_trunc('month', d) ORDER BY d
                      ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS gmv_mtd
FROM daily_gmv;`}
);
