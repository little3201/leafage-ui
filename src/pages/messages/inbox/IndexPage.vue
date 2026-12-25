<template>
  <q-page padding>
    <div class="row q-gutter-md">
      <div class="col-3">
        <q-card flat class="column no-wrap" style="height: calc(100vh - 160px)">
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
              <q-btn-toggle
                v-model="status"
                no-caps
                rounded
                unelevated
                toggle-color="primary"
                color="white"
                size="sm"
                text-color="primary"
                :options="[
                  { label: $t('label.all'), value: '' },
                  { label: $t('label.unread'), value: 'UNREAD' }
                ]"
                style="border: 1px solid #027be3"
                @update:model-value="onToggleChange"
              />

              <q-btn flat size="sm" @click="readRows">
                {{ $t("action.readAll") }}
              </q-btn>
            </div>
          </q-card-section>
          <q-separator inset />
          <q-card-section
            class="col column no-wrap q-pa-none"
            style="min-height: 0"
          >
            <div ref="scrollTargetRef" class="col overflow-auto">
              <q-infinite-scroll
                ref="infiniteScrollRef"
                :scroll-target="scrollTargetRef ?? undefined"
                @load="onRequest"
                :offset="100"
                :disable="!hasMore"
              >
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
                        <q-chip
                          size="xs"
                          square
                          color="primary"
                          text-color="white"
                        >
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
                <template #loading>
                  <div class="row justify-center q-my-md">
                    <q-spinner-dots color="primary" size="40px" />
                  </div>
                </template>
              </q-infinite-scroll>
            </div>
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
import type { QInfiniteScroll } from "quasar";
import { nextTick, reactive, ref, computed } from "vue";
import { actionIcon } from "@/utils";
import { useRoute, useRouter } from "vue-router";
import { useI18n } from "vue-i18n";

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const infiniteScrollRef = ref<QInfiniteScroll | null>(null);
const scrollTargetRef = ref<HTMLElement | null>(null);

const hasMore = ref<boolean>(true);
const loading = ref<boolean>(false);

const rows = ref<Array<MessageInbox>>([]);
const status = ref<string>("");
const filter = reactive<Filter<MessageInbox>>({
  status: { op: "eq", value: status.value }
});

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

/**
 * 查询列表
 */
async function onRequest(index: number, done: (stop?: boolean) => void) {
  if (loading.value) {
    done();
    return;
  }

  loading.value = true;

  const { page, rowsPerPage, sortBy, descending } = pagination.value;

  const params: Pagination = {
    page,
    size: rowsPerPage,
    descending
  };

  if (sortBy) {
    params.sortBy = sortBy;
  }

  try {
    const res = await retrieveMessageInboxs(params, filter);

    const sortedRows = [...(res.data.content ?? [])].sort(
      (a: MessageInbox, b: MessageInbox) =>
        date.getDateDiff(
          b.message.publishedAt,
          a.message.publishedAt,
          "seconds"
        )
    );

    const totalElements: number =
      res.data.page?.totalElements ?? res.data.totalElements ?? 0;

    // 追加数据，而不是覆盖数据
    rows.value.push(...sortedRows);

    pagination.value.rowsNumber = totalElements;

    // 更新下一页页码
    pagination.value.page++;

    // 判断是否还有下一页
    hasMore.value = rows.value.length < totalElements && sortedRows.length > 0;

    // 初始化右侧详情
    if (!row.value.id && sortedRows.length > 0) {
      row.value = { ...sortedRows[0].message };
    }

    // URL 指定消息
    const messageId = route.query.messageId;
    if (messageId) {
      const target = rows.value.find(
        item => item.message.id === Number(messageId)
      );

      if (target) {
        await readRow(target, false);
      }
    }

    done(!hasMore.value);
  } catch {
    hasMore.value = false;
    done(true);
  } finally {
    loading.value = false;
  }
}

async function readRow(data: MessageInbox, clearQueryHistory = true) {
  row.value = { ...data.message };

  if (data.id && data.status === "UNREAD") {
    await readMessageInbox(data.id);

    data.status = "READ";
  }

  if (clearQueryHistory && route.query.messageId) {
    router.replace({ query: {} });
  }
}

/**
 * read all
 */
async function readRows() {
  await readAllMessageInbox();
  refreshRows();
}

function onToggleChange() {
  if (filter.status) {
    filter.status.value = status.value;
  }

  refreshRows();
}

function removeRow(id: number, title: string) {
  Dialog.create({
    title: t("action.remove"),
    message: t("tips.removeWarning", {
      module: t("page.messageInbox"),
      data: title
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
      refreshRows();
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

async function refreshRows() {
  pagination.value.page = 1;
  pagination.value.rowsNumber = 0;

  rows.value = [];
  hasMore.value = true;

  await nextTick();

  infiniteScrollRef.value?.reset();
  infiniteScrollRef.value?.resume();
  infiniteScrollRef.value?.trigger();
}
</script>
