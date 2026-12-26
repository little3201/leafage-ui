<template>
  <q-page padding>
    <q-dialog v-model="visible" persistent>
      <q-card>
        <q-card-section class="flex items-center q-pb-none">
          <div class="text-h6">{{ $t("page.operationLogs") }}</div>
          <q-space />
          <q-btn :icon="actionIcon('cancel')" flat round dense v-close-popup />
        </q-card-section>

        <q-card-section>
          <div class="row q-gutter-md">
            <p
              ><strong>{{ $t("label.title") }}</strong
              >{{ form.title }}</p
            >
            <p
              ><strong>{{ $t("label.scope") }}</strong
              >{{ form.scope }}</p
            >
            <p>
              <strong>{{ $t("label.status") }}</strong>
              <q-chip
                size="sm"
                :color="form.status === 'SUCCEED' ? 'positive' : 'negative'"
                text-color="white"
              >
                {{ form.status }}
              </q-chip>
            </p>
          </div>

          <div class="q-gutter-md">
            <p
              ><strong>{{ $t("label.type") }}</strong>
              {{ form.type }}
            </p>
            <p
              ><strong>{{ $t("label.targets") }}</strong>
              {{ form.targets }}
            </p>
            <p
              ><strong>{{ $t("label.status") }}</strong>
              {{ form.status }}
            </p>
          </div>

          <div class="row q-gutter-md">
            <p
              ><strong>{{ $t("label.body") }}</strong>
              {{ form.body }}
            </p>
            <p
              ><strong>{{ $t("label.sender") }}</strong>
              {{ form.sender }}
            </p>
          </div>
          <div class="row q-gutter-md">
            <p
              ><strong>{{ $t("label.publishedAt") }}</strong>
              {{ form.publishedAt }}
            </p>
          </div>
        </q-card-section>
      </q-card>
    </q-dialog>

    <q-table
      ref="tableRef"
      flat
      selection="multiple"
      v-model:selected="selected"
      :rows="rows"
      :columns="columns"
      row-key="id"
      v-model:pagination="pagination"
      :loading="loading"
      binary-state-sort
      @request="onRequest"
      class="full-width"
    >
      <template v-slot:top-left>
        <q-input
          dense
          debounce="300"
          filled
          v-model="filter.title!.value"
          clearable
          style="max-width: 200px"
          placeholder="Search"
        >
          <template v-slot:prepend>
            <q-icon :name="actionIcon('search')" />
          </template>
        </q-input>
        <q-btn
          title="refresh"
          round
          padding="xs"
          flat
          color="primary"
          class="q-ml-sm"
          :disable="loading"
          :icon="actionIcon('refresh')"
          @click="refresh"
        />
      </template>
      <template v-slot:top-right>
        <q-btn
          v-if="hasAction($route.name, 'clear')"
          title="clear"
          round
          padding="xs"
          flat
          color="negative"
          class="q-mx-sm"
          :icon="actionIcon('clear')"
        />
        <q-btn
          v-if="hasAction($route.name, 'export')"
          title="export"
          round
          padding="xs"
          flat
          color="primary"
          :icon="actionIcon('export')"
          @click="exportTable(columns, rows)"
        />
      </template>

      <template v-slot:header="props">
        <q-tr :props="props">
          <q-th auto-width>
            <q-checkbox dense color="primary" v-model="props.selected" />
          </q-th>
          <q-th v-for="col in props.cols" :key="col.name" :props="props">
            <span v-if="col.label === 'body'">{{
              $t("label.request.body")
            }}</span>
            <span v-else>{{ $t(`label.${col.label}`) }}</span>
          </q-th>
        </q-tr>
      </template>

      <template v-slot:body-cell-title="props">
        <q-td :props="props">
          <q-btn
            :title="props.row.title"
            flat
            no-caps
            padding="none"
            color="primary"
            @click="showRow(props.row)"
          >
            {{ props.row.title }}
          </q-btn>
        </q-td>
      </template>
      <template v-slot:body-cell-type="props">
        <q-td :props="props">
          <q-chip square size="sm" color="primary" text-color="white">
            {{ props.row.type }}
          </q-chip>
        </q-td>
      </template>
      <template v-slot:body-cell-scope="props">
        <q-td :props="props">
          <q-badge
            :color="messageScopeTypes[props.row.scope]"
            rounded
            class="q-mr-xs"
          />
          {{ props.row.scope }}
        </q-td>
      </template>
      <template v-slot:body-cell-targets="props">
        <q-td :props="props">
          <q-chip
            outline
            v-for="(item, index) in visibleArray<MessageTarget>(
              props.row.targets,
              3
            )"
            :key="index"
            :label="item.name"
            :color="messageScopeTypes[props.row.scope]"
            text-color="white"
            class="q-mr-sm"
            size="sm"
          />
          <template v-if="props.row.targets && props.row.targets.length > 3">
            <q-chip
              outline
              color="primary"
              text-color="white"
              class="q-mr-sm"
              size="sm"
            >
              + {{ props.row.targets.length - 3 }}
              <q-tooltip>
                <q-chip
                  outline
                  v-for="(item, index) in props.row.targets.slice(3)"
                  :key="index"
                  :label="item.name"
                  :color="messageScopeTypes[props.row.scope]"
                  text-color="white"
                  class="q-mr-sm"
                  size="sm"
                />
              </q-tooltip>
            </q-chip>
          </template>
        </q-td>
      </template>
      <template v-slot:body-cell-status="props">
        <q-td :props="props">
          <q-chip
            size="sm"
            :color="messageStatus[props.row.status]"
            text-color="white"
          >
            {{ props.row.status }}
          </q-chip>
        </q-td>
      </template>
      <template v-slot:body-cell-publishedAt="props">
        <q-td :props="props">
          {{
            props.row.publishedAt
              ? date.formatDate(props.row.publishedAt, "YYYY-MM-DD HH:mm")
              : "-"
          }}
        </q-td>
      </template>
      <template v-slot:body-cell-id="props">
        <q-td :props="props">
          <q-btn
            v-if="hasAction($route.name, 'modify')"
            title="modify"
            padding="xs"
            flat
            round
            color="primary"
            :icon="actionIcon('modify')"
            @click="saveRow(props.row)"
          />
          <q-btn
            v-if="hasAction($route.name, 'remove')"
            title="remove"
            padding="xs"
            flat
            round
            color="negative"
            :icon="actionIcon('remove')"
            @click="removeRow(props.row.id, props.row.title)"
          />
        </q-td>
      </template>
    </q-table>
  </q-page>
</template>

<script setup lang="ts">
import { removeMessage, retrieveMessages } from "@/api/messages";
import type { Filter, Message, MessageTarget, Pagination } from "@/types";
import { messageStatus, messageScopeTypes } from "@/constants";
import { exportTable, actionIcon, hasAction, visibleArray } from "@/utils";
import type { QTable, QTableColumn, QTableProps } from "quasar";
import { Dialog, Notify, date } from "quasar";
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";

const { t } = useI18n();
const visible = ref<boolean>(false);

const tableRef = ref<QTable>();
const rows = ref<Array<Message>>([]);
const filter = reactive<Filter<Message>>({
  title: { op: "eq", value: undefined }
});
const loading = ref<boolean>(false);

const initialValues: Message = {
  id: null,
  title: "",
  scope: "ALL",
  type: null,
  targets: []
};
const form = ref<Message>({ ...initialValues });

const pagination = ref({
  sortBy: "",
  descending: true,
  page: 1,
  rowsPerPage: 7,
  rowsNumber: 0
});

const selected = ref([]);

const columns: QTableColumn<Message>[] = [
  { name: "title", label: "title", align: "left", field: "title" },
  { name: "type", label: "type", align: "left", field: "type" },
  { name: "scope", label: "scope", align: "left", field: "scope" },
  { name: "targets", label: "targets", align: "left", field: "targets" },
  { name: "status", label: "status", align: "center", field: "status" },
  {
    name: "publishedAt",
    label: "publishedAt",
    align: "center",
    field: "publishedAt"
  },
  { name: "id", label: "actions", align: "center", field: "id" }
];

onMounted(() => {
  tableRef.value?.requestServerInteraction();
});

/**
 * 查询列表
 */
async function onRequest(
  props: Parameters<NonNullable<QTableProps["onRequest"]>>[0]
) {
  loading.value = true;

  const { page, rowsPerPage, sortBy, descending } = props.pagination;
  const params: Pagination = { page, size: rowsPerPage, descending };
  if (sortBy) {
    params.sortBy = sortBy;
    params.descending = descending;
  }

  try {
    const res = await retrieveMessages(params, filter);
    pagination.value.page = page;
    pagination.value.rowsPerPage = rowsPerPage;
    pagination.value.sortBy = sortBy;
    pagination.value.descending = descending;

    rows.value = res.data.content;
    pagination.value.rowsNumber = res.data.page.totalElements;
  } catch {
    rows.value = [];
    pagination.value.rowsNumber = 0;
  } finally {
    loading.value = false;
  }
}

function refresh() {
  tableRef.value?.requestServerInteraction();
}

async function showRow(row: Message) {
  form.value = { ...row };

  visible.value = true;
}

function saveRow(row: Message) {
  form.value = row ? { ...row } : { ...initialValues };

  visible.value = true;
}

function removeRow(id: number, title: string) {
  Dialog.create({
    title: t("action.remove"),
    message: t("tips.removeWarning", {
      title: t("page.messages"),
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
      await removeMessage(id);
      refresh();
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
