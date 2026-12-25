<template>
  <q-page padding>
    <div class="row q-gutter-md">
      <div class="col-3">
        <q-card flat>
          <q-card-section>
            <q-input
              dense
              debounce="300"
              filled
              v-model="search"
              clearable
              placeholder="Search"
            >
              <template v-slot:prepend>
                <q-icon :name="actionIcon('search')" />
              </template>
            </q-input>

            <div class="q-mt-md flex justify-between">
              <q-btn-group flat>
                <q-btn size="sm" color="primary" :label="$t('label.all')" />
                <q-btn size="sm" color="grey" :label="$t('label.unread')" />
              </q-btn-group>

              <q-btn flat size="sm">
                {{ $t("action.readAll") }}
              </q-btn>
            </div>
          </q-card-section>
          <q-separator inset />
          <q-card-section>
            <q-list separator>
              <q-item
                clickable
                v-ripple
                v-for="(row, index) in filteredRows"
                :key="index"
                @click="readRow(row)"
              >
                <q-item-section>
                  <q-item-label>
                    {{ row.message.title }}
                    <q-chip size="xs" square color="primary" text-color="white">
                      {{ row.message.type }}
                    </q-chip>
                  </q-item-label>
                  <q-item-label caption lines="2">
                    {{ row.message.body }}
                  </q-item-label>
                  <q-item-label caption>
                    {{
                      row.message.publishedAt
                        ? date.formatDate(
                            row.message.publishedAt,
                            "YYYY-MM-DD HH:mm:ss"
                          )
                        : "-"
                    }}
                  </q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-card-section>
        </q-card>
      </div>

      <div class="col">
        <q-card flat>
          <q-card-section v-if="row">
            {{ row.title }}
            <q-chip size="xs" square color="primary" text-color="white">
              {{ row.type }}
            </q-chip>
            <div>
              <q-chip class="q-mx-4" size="sm">
                {{ $t("label.sender") }}：{{ row.sender }}
              </q-chip>
              <q-chip type="success" size="sm">
                {{ $t("label.publishedAt") }}：{{
                  row.publishedAt
                    ? date.formatDate(row.publishedAt, "YYYY-MM-DD HH:mm:ss")
                    : ""
                }}
              </q-chip>
            </div>
          </q-card-section>
          <q-separator inset />
          <q-card-section>
            {{ row.body }}
          </q-card-section>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import {
  readMessageInbox,
  readAllMessageInbox,
  removeMessageInbox,
  retrieveMessageInboxs
} from "@/api/messages/inbox";
import type { Filter, Message, MessageInbox, Pagination } from "@/types";
import { Dialog, Notify, date } from "quasar";
import { onMounted, reactive, ref, computed } from "vue";
import { actionIcon } from "@/utils";
import { useRoute, useRouter } from "vue-router";
import { useI18n } from "vue-i18n";

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const rows = ref<Array<MessageInbox>>([]);

const status = ref("");
const filter = reactive<Filter<MessageInbox>>({
  status: { op: "eq", value: status.value }
});
const loading = ref<boolean>(false);

const initialValues: Message = {
  id: null,
  title: "",
  scope: "ALL",
  type: null,
  targets: []
};
const row = ref<Message>({ ...initialValues });

const search = ref<string>("");
const filteredRows = computed<Array<MessageInbox>>(() => {
  const keyword = search.value.trim();

  return keyword
    ? rows.value.filter(item => item.message.title.includes(keyword))
    : rows.value;
});

const pagination = ref({
  sortBy: "",
  descending: true,
  page: 1,
  rowsPerPage: 7,
  rowsNumber: 0
});

onMounted(() => {
  onRequest();
});

/**
 * 查询列表
 */
async function onRequest() {
  loading.value = true;

  const { page, rowsPerPage, sortBy, descending } = pagination.value;
  const params: Pagination = { page, size: rowsPerPage, descending };
  if (sortBy) {
    params.sortBy = sortBy;
    params.descending = descending;
  }

  try {
    const res = await retrieveMessageInboxs(params, filter);
    pagination.value.page = page;
    pagination.value.rowsPerPage = rowsPerPage;
    pagination.value.sortBy = sortBy;
    pagination.value.descending = descending;

    const sortedRows = [...res.data.content].sort(
      (a: MessageInbox, b: MessageInbox) =>
        date.getDateDiff(
          b.message.publishedAt,
          a.message.publishedAt,
          "seconds"
        )
    );
    pagination.value.rowsNumber = res.data.totalElements;

    const messageId = route.query.messageId;
    if (messageId) {
      const target = rows.value.find(
        item => item.message.id === Number(messageId)
      );

      if (target) {
        await readRow(target.message, false);
      }
    } else if (row.value.id) {
      row.value = { ...row.value };
    } else if (sortedRows.length > 0 && sortedRows[0]?.message) {
      row.value = sortedRows[0]?.message;
    }
    rows.value = sortedRows;
  } catch {
    rows.value = [];
    pagination.value.rowsNumber = 0;
  } finally {
    loading.value = false;
  }
}

async function readRow(data: MessageInbox, clearQueryHisgory = true) {
  row.value = { ...data.message };
  if (data.id && data.status === "UNREAD") {
    await readMessageInbox(data.id);
    await onRequest();
  }
  if (clearQueryHisgory && route.query.messageId) {
    router.replace({ query: {} });
  }
}

/**
 * read all
 */
async function readRows() {
  await readAllMessageInbox();
  await onRequest();
}

function removeRow(id: number, module: string) {
  Dialog.create({
    title: t("action.remove"),
    message: t("tips.removeWarning", {
      module: t("page.operationLogs"),
      data: module
    }),
    html: true,
    cancel: {
      label: t("action.cancel"),
      flat: true,
      color: "primary"
    },
    ok: {
      label: t("tips.removeButtonText"),
      flat: true,
      color: "negative"
    },
    persistent: true
  }).onOk(async () => {
    if (id === null) {
      return;
    }

    try {
      await removeMessageInbox(id);
      onRequest();
      Notify.create({
        message: t("message.success", { action: t("action.remove") }),
        type: "positive"
      });
    } catch {
      Notify.create({
        message: t("message.error", { action: t("action.remove") }),
        type: "negative"
      });
    }
  });
}
</script>
