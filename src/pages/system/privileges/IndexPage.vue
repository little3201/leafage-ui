<template>
  <q-page padding>
    <q-dialog v-model="visible" persistent>
      <q-card style="min-width: 25em">
        <q-form @submit="onSubmit">
          <q-card-section>
            <div class="text-h6">{{ $t("action.modify") }}</div>
          </q-card-section>

          <q-card-section>
            <div class="row q-col-gutter-x-md">
              <q-input
                outlined
                dense
                v-model="form.name"
                :label="$t('label.name')"
                lazy-rules
                :rules="[
                  val => (val && val.length > 0) || $t('placeholder.inputText')
                ]"
                class="col-6"
              />
              <q-input
                outlined
                dense
                v-model="form.path"
                :label="$t('label.path')"
                lazy-rules
                :rules="[
                  val => (val && val.length > 0) || $t('placeholder.inputText')
                ]"
                class="col-6"
              />
            </div>

            <div class="row q-col-gutter-x-md">
              <q-input
                outlined
                dense
                v-model="form.component"
                :label="$t('label.component')"
                lazy-rules
                :rules="[
                  val => (val && val.length > 0) || $t('placeholder.inputText')
                ]"
                class="col-6"
              />
              <q-select
                outlined
                dense
                v-model="form.redirect"
                :label="$t('label.redirect')"
                :options="subset"
                emit-value
                option-value="id"
                option-label="name"
                style="width: 50%"
                class="col-6"
              />
            </div>

            <div v-if="!form.redirect" class="row q-gutter-xs">
              <q-chip
                v-for="(item, idx) in buttonOptions"
                :key="idx"
                :selected="form.actions?.includes(item.name)"
                :color="actionTypes[item.name]"
              >
                {{ $t(item.name) }}
              </q-chip>
            </div>
          </q-card-section>

          <q-card-actions align="right">
            <q-btn
              title="cancel"
              type="reset"
              unelevated
              :label="$t('action.cancel')"
              v-close-popup
            />
            <q-btn
              title="submit"
              type="submit"
              flat
              :label="$t('action.submit')"
              color="primary"
            />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>

    <q-table
      ref="tableRef"
      flat
      :rows="rows"
      :columns="columns"
      row-key="id"
      :loading="loading"
      v-model:pagination="pagination"
      binary-state-sort
      @request="onRequest"
      class="full-width"
    >
      <template v-slot:top-left>
        <q-input
          dense
          debounce="300"
          filled
          v-model="filter.name!.value"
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
          v-if="hasAction($route.name, 'import')"
          title="import"
          round
          padding="xs"
          flat
          color="primary"
          class="q-mx-sm"
          :disable="loading"
          :icon="actionIcon('import')"
          @click="importRow"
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
          <q-th auto-width />
          <q-th v-for="col in props.cols" :key="col.name" :props="props">
            {{ $t(`label.${col.label}`) }}
          </q-th>
        </q-tr>
      </template>

      <template v-slot:body="props">
        <q-tr :props="props">
          <q-td auto-width>
            <q-btn
              v-if="props.row.count > 0"
              title="expand"
              round
              flat
              dense
              @click="props.expand = !props.expand"
              :icon="
                props.expand
                  ? 'sym_r_keyboard_arrow_down'
                  : 'sym_r_keyboard_arrow_right'
              "
            />
          </q-td>
          <q-td v-for="col in props.cols" :key="col.name">
            <div v-if="col.name === 'id'" class="text-center">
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
                v-if="props.row.enabled && hasAction($route.name, 'disable')"
                title="disable"
                padding="xs"
                flat
                round
                color="warning"
                :icon="actionIcon('disable')"
                @click="disableRow(props.row.id)"
              />
              <q-btn
                v-else-if="hasAction($route.name, 'enable')"
                title="enable"
                padding="xs"
                flat
                round
                color="positive"
                :icon="actionIcon('enable')"
                @click="enableRow(props.row.id)"
              />
            </div>
            <div v-else-if="col.name === 'name'">
              <q-icon
                :name="`sym_r_${pageIcons[props.row.name]}`"
                size="sm"
                class="q-pr-sm"
              />{{ $t(`page.${col.value}`) }}
            </div>
            <div v-else-if="col.name === 'actions'">
              <q-chip
                v-for="(item, index) in visibleArray<string>(
                  props.row.actions,
                  3
                )"
                :key="index"
                :label="$t(`action.${item}`)"
                :color="actionTypes[item]"
                text-color="white"
                class="q-mr-sm"
                size="sm"
              />
              <template
                v-if="props.row.actions && props.row.actions.length > 3"
              >
                <q-chip
                  color="primary"
                  text-color="white"
                  class="q-mr-sm"
                  size="sm"
                >
                  + {{ props.row.actions.length - 3 }}
                  <q-tooltip>
                    <q-chip
                      v-for="(item, index) in props.row.actions.slice(3)"
                      :key="index"
                      :label="$t(`action.${item}`)"
                      :color="actionTypes[item]"
                      text-color="white"
                      class="q-mr-sm"
                      size="sm"
                    />
                  </q-tooltip>
                </q-chip>
              </template>
            </div>
            <div v-else-if="col.name === 'enabled'" class="text-center">
              <q-badge
                :color="props.row.enabled ? 'positive' : 'negative'"
                rounded
                class="q-mr-xs"
              />
              {{ props.row.enabled ? $t("label.yes") : $t("label.no") }}
            </div>
            <span v-else>{{ col.value }}</span>
          </q-td>
        </q-tr>
        <q-tr v-show="props.expand" :props="props">
          <q-td colspan="100%">
            <sub-page
              v-if="props.expand"
              :title="props.row.name"
              :superior-id="props.row.id"
              :options="buttonOptions"
            />
          </q-td>
        </q-tr>
      </template>
    </q-table>

    <!-- import -->
    <q-dialog v-model="importVisible" persistent>
      <q-card>
        <q-card-section class="flex items-center q-pb-none">
          <div class="text-h6">{{ $t("action.import") }}</div>
          <q-space />
          <q-btn :icon="actionIcon('cancel')" flat round dense v-close-popup />
        </q-card-section>

        <q-card-section>
          <q-uploader
            flat
            bordered
            :headers="[
              {
                name: 'Authorization',
                value: `Bearer ${userStore.accessToken}`
              }
            ]"
            :factory="onUpload"
            @uploaded="onUploaded"
            accept=".csv,.xls,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
          />
        </q-card-section>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { retrieveDictionarySubset } from "@/api/dictionaries";
import {
  enablePrivilege,
  disablePrivilege,
  importPrivileges,
  modifyPrivilege,
  retrievePrivileges
} from "@/api/system/privileges";
import { actionTypes, pageIcons } from "@/constants";
import { useUserStore } from "@/stores/user";
import type { Dictionary, Filter, Pagination, Privilege } from "@/types";
import { exportTable, visibleArray, actionIcon, hasAction } from "@/utils";
import type { QTable, QTableColumn, QTableProps } from "quasar";
import { Notify } from "quasar";
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import SubPage from "./SubPage.vue";

const { t } = useI18n();
const userStore = useUserStore();

const visible = ref<boolean>(false);
const importVisible = ref<boolean>(false);

const tableRef = ref<QTable>();
const rows = ref<Array<Privilege>>([]);
const filter = reactive<Filter<Privilege>>({
  name: { op: "like", value: undefined }
});
const loading = ref<boolean>(false);
const buttonOptions = ref<Array<Dictionary>>([]);

const initialValues: Privilege = {
  id: null,
  name: "",
  superiorId: null,
  path: "",
  component: "",
  actions: []
};
const form = ref<Privilege>({ ...initialValues });

const pagination = ref({
  sortBy: "",
  descending: false,
  page: 1,
  rowsPerPage: 7,
  rowsNumber: 0
});

const columns: QTableColumn<Privilege>[] = [
  { name: "name", label: "name", align: "left", field: "name", sortable: true },
  { name: "path", label: "path", align: "left", field: "path", sortable: true },
  { name: "actions", label: "actions", align: "left", field: "actions" },
  { name: "enabled", label: "enabled", align: "center", field: "enabled" },
  { name: "id", label: "actions", align: "center", field: "id" }
];

const subset = ref<Array<Privilege>>();

onMounted(async () => {
  refresh();

  const res = await retrieveDictionarySubset(100);
  buttonOptions.value = res.data;
});

/**
 * 查询列表
 */
async function onRequest(
  props: Parameters<NonNullable<QTableProps["onRequest"]>>[0]
) {
  loading.value = true;

  const { page, rowsPerPage, sortBy, descending } = props.pagination;
  const params: Pagination = { page, size: rowsPerPage };
  if (sortBy) {
    params.sortBy = sortBy;
    params.descending = descending;
  }

  try {
    const res = await retrievePrivileges(params, filter);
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

function importRow() {
  importVisible.value = true;
}

function refresh() {
  tableRef.value?.requestServerInteraction();
}

async function enableRow(id: number) {
  try {
    await enablePrivilege(id);
    refresh();
    Notify.create({
      message: t("message.success", { action: t("action.enable") }),
      type: "positive"
    });
  } catch {
    Notify.create({
      message: t("message.error", { action: t("action.enable") }),
      type: "negative"
    });
  }
}

async function disableRow(id: number) {
  try {
    await disablePrivilege(id);
    refresh();
    Notify.create({
      message: t("message.success", { action: t("action.disable") }),
      type: "positive"
    });
  } catch {
    Notify.create({
      message: t("message.error", { action: t("action.disable") }),
      type: "negative"
    });
  }
}

function saveRow(row?: Privilege) {
  form.value = row ? { ...row } : { ...initialValues };

  visible.value = true;
}

async function onSubmit() {
  if (form.value.id) {
    try {
      await modifyPrivilege(form.value.id, form.value);
      visible.value = false;
      Notify.create({
        message: t("message.success", {
          action: form.value.id ? t("action.modify") : t("action.create")
        }),
        type: "positive"
      });

      refresh();
    } catch {
      Notify.create({
        message: t("message.error", {
          action: form.value.id ? t("action.modify") : t("action.create")
        }),
        type: "negative"
      });
    }
  }
}

function onUploaded() {
  importVisible.value = false;
  refresh();
  Notify.create({
    message: t("message.success", { action: t("action.import") }),
    type: "positive"
  });
}

async function onUpload(files: readonly File[]) {
  if (!files || files.length === 0 || !files[0]) {
    throw new Error("No file provided");
  }
  try {
    const res = await importPrivileges(files[0]);
    return res.data;
  } catch {
    Notify.create({
      message: t("message.error", { action: t("action.import") }),
      type: "negative"
    });
  }
}
</script>
