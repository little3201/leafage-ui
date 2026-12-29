<template>
  <q-page padding>
    <q-dialog v-model="createVisible" persistent>
      <q-card style="min-width: 25em">
        <q-form @submit="onCreateSubmit">
          <q-card-section>
            <div class="text-h6">
              {{ $t("action.create") }}{{ $t("label.directory") }}
            </div>
          </q-card-section>

          <q-card-section>
            <q-input
              outlined
              dense
              v-model="form.name"
              :label="$t('label.name')"
              lazy-rules
              :rules="[
                val => (val && val.length > 0) || $t('placeholder.inputText')
              ]"
            />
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

    <q-dialog v-model="visible" persistent>
      <q-card style="min-width: 25em">
        <q-card-section class="flex items-center q-pb-none">
          <div class="text-h6">{{ $t("page.files") }}</div>
          <q-space />
          <q-btn
            :icon="actionIcon('cancel')"
            flat
            round
            dense
            v-close-popup
            class="q-pr-none"
          />
        </q-card-section>

        <q-card-section>
          <div class="row flex-center q-gutter-md">
            <q-img
              v-if="row.contentType && row.contentType.includes('image')"
              :src="row.path"
            />
            <q-icon v-else name="sym_r_docs" size="80px" />
          </div>

          <div class="q-gutter-md q-mt-md">
            <p
              ><strong>{{ $t("label.name") }}</strong>
              {{ row.name }}
            </p>
            <p
              ><strong>{{ $t("label.size") }}</strong>
              {{ humanStorageSize(row.size) }}
            </p>
            <p
              ><strong>{{ $t("label.contentType") }}</strong>
              {{ row.contentType }}
            </p>
            <p
              ><strong>{{ $t("label.lastModifiedDate") }}</strong>
              {{
                row.lastModifiedDate
                  ? date.formatDate(row.lastModifiedDate, "YYYY-MM-DD HH:mm")
                  : "-"
              }}
            </p>
          </div>
        </q-card-section>
      </q-card>
    </q-dialog>

    <q-dialog v-model="uploadVisible" persistent>
      <q-card style="min-width: 25em">
        <q-form @submit="onSubmit">
          <q-card-section>
            <div class="text-h6">{{ $t("page.files") }}</div>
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
            />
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

    <div class="row q-col-gutter-md">
      <div style="width: 256px">
        <q-card flat>
          <q-card-section>
            <p><strong>Space Usage</strong></p>
            <q-circular-progress
              show-value
              rounded
              :thickness="0.15"
              class="text-light-blue q-ma-md"
              :value="81"
              size="180px"
              font-size="16px"
              color="light-blue"
              track-color="grey-3"
            >
              <p class="q-px-md q-mb-sm">Free Space</p>
              <p class="text-h5">23G/50G</p>
            </q-circular-progress>
          </q-card-section>
        </q-card>

        <q-card flat class="q-mt-md">
          <q-card-section>
            <p><strong>Categories</strong></p>
            <q-list>
              <q-item clickable v-ripple>
                <q-item-section avatar top>
                  <q-avatar
                    icon="sym_r_imagesmode"
                    color="positive"
                    text-color="white"
                  />
                </q-item-section>
                <q-item-section>Images</q-item-section>
              </q-item>

              <q-item clickable v-ripple>
                <q-item-section avatar top>
                  <q-avatar
                    icon="sym_r_videocam"
                    color="primary"
                    text-color="white"
                  />
                </q-item-section>
                <q-item-section>Videos</q-item-section>
              </q-item>

              <q-item clickable v-ripple>
                <q-item-section avatar top>
                  <q-avatar
                    icon="sym_r_docs"
                    color="warning"
                    text-color="white"
                  />
                </q-item-section>
                <q-item-section>Document</q-item-section>
              </q-item>
            </q-list>
          </q-card-section>
        </q-card>
      </div>

      <div class="col">
        <q-table
          ref="tableRef"
          flat
          :rows="rows"
          :columns="columns"
          row-key="id"
          v-model:pagination="pagination"
          :loading="loading"
          binary-state-sort
          @request="onRequest"
          class="full-width"
          @row-click="onRowClick"
        >
          <template v-slot:top-left>
            <q-breadcrumbs class="cursor-pointer">
              <template v-slot:separator>
                <q-icon
                  size="1.5em"
                  name="sym_r_chevron_right"
                  color="primary"
                />
              </template>
              <q-breadcrumbs-el
                label="全部文件夹"
                @click="handleBreadcrumbClick(-1)"
              />
              <q-breadcrumbs-el
                v-for="(row, index) in expandRows"
                :key="index"
                :label="row.name"
                @click="handleBreadcrumbClick(index)"
              />
            </q-breadcrumbs>
          </template>
          <template v-slot:top-right>
            <q-input
              dense
              debounce="300"
              filled
              v-model="filter.name!.value"
              clearable
              style="max-width: 200px"
              placeholder="Search"
            >
              <template v-slot:append>
                <q-icon :name="actionIcon('search')" />
              </template>
            </q-input>
            <q-btn
              title="refresh"
              round
              padding="xs"
              flat
              color="primary"
              class="q-mx-sm"
              :disable="loading"
              :icon="actionIcon('refresh')"
              @click="refresh"
            />
            <q-btn
              v-if="hasAction($route.name, 'create')"
              title="create"
              round
              padding="xs"
              color="primary"
              :disable="loading"
              :icon="actionIcon('create')"
              @click="createRow"
            />
            <q-btn
              v-if="hasAction($route.name, 'upload')"
              title="upload"
              round
              padding="xs"
              color="primary"
              :disable="loading"
              :icon="actionIcon('upload')"
              @click="uploadRow"
            />
          </template>

          <template v-slot:header="props">
            <q-tr :props="props">
              <q-th v-for="col in props.cols" :key="col.name" :props="props">
                {{ $t(`label.${col.label}`) }}
              </q-th>
            </q-tr>
          </template>

          <template v-slot:body-cell-name="props">
            <q-td :props="props">
              <q-btn
                :title="props.row.name"
                flat
                rounded
                no-caps
                color="primary"
              >
                <q-icon v-if="props.row.directory" name="sym_r_folder_open" />
                <template v-else-if="props.row.regularFile">
                  <q-icon
                    v-if="
                      props.row.contentType &&
                      props.row.contentType.includes('image')
                    "
                    name="sym_r_image"
                  />
                  <q-icon v-else name="sym_r_docs" />
                </template>
                <span class="q-ml-xs">{{ props.row.name }}</span>
              </q-btn>
            </q-td>
          </template>
          <template v-slot:body-cell-size="props">
            <q-td :props="props">
              {{ humanStorageSize(props.row.size) }}
            </q-td>
          </template>
          <template v-slot:body-cell-lastModifiedDate="props">
            <q-td :props="props">
              {{
                props.row.lastModifiedDate
                  ? date.formatDate(
                      props.row.lastModifiedDate,
                      "YYYY-MM-DD HH:mm"
                    )
                  : "-"
              }}
            </q-td>
          </template>
          <template v-slot:body-cell-enabled="props">
            <q-td :props="props">
              <q-badge
                :color="props.row.enabled ? 'positive' : 'negative'"
                rounded
                class="q-mr-xs"
              />
              {{ props.row.enabled ? $t("label.yes") : $t("label.no") }}
            </q-td>
          </template>
          <template v-slot:body-cell-id="props">
            <q-td :props="props">
              <q-btn
                v-if="hasAction($route.name, 'download')"
                title="download"
                padding="xs"
                flat
                round
                color="primary"
                :icon="actionIcon('download')"
                @click="downloadRow(props.row.id)"
              />
              <q-btn
                v-if="hasAction($route.name, 'remove')"
                title="remove"
                padding="xs"
                flat
                round
                color="negative"
                :icon="actionIcon('remove')"
                @click="removeRow(props.row.id, props.row.name)"
                class="q-mx-sm"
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
            </q-td>
          </template>
        </q-table>
      </div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import {
  createDirectory,
  downloadFile,
  enableFile,
  disableFile,
  removeFile,
  retrieveFiles,
  uploadFile
} from "@/api/file-records";
import { useUserStore } from "@/stores/user";
import type { FileRecord, Filter, Pagination } from "@/types";
import type { QTable, QTableColumn, QTableProps } from "quasar";
import { date, Dialog, format, Notify } from "quasar";
import { actionIcon, hasAction } from "@/utils";
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";

const { t } = useI18n();
const { humanStorageSize } = format;
const userStore = useUserStore();
const visible = ref<boolean>(false);
const createVisible = ref<boolean>(false);
const uploadVisible = ref<boolean>(false);

const tableRef = ref<QTable>();
const rows = ref<Array<FileRecord>>([]);

const expandRows = ref<Array<FileRecord>>([]);
const currentRowId = ref<number | null>(null);
const filter = reactive<Filter<FileRecord>>({
  superiorId: { op: "eq", value: currentRowId.value },
  name: { op: "like", value: undefined }
});
const loading = ref<boolean>(false);

const initialValues: FileRecord = {
  id: null,
  superiorId: null,
  name: "",
  size: 0,
  path: "",
  directory: false
};
const row = ref<FileRecord>({ ...initialValues });
const form = ref<FileRecord>({ ...initialValues });

const pagination = ref({
  sortBy: "",
  descending: true,
  page: 1,
  rowsPerPage: 7,
  rowsNumber: 0
});

const columns: QTableColumn<FileRecord>[] = [
  { name: "name", label: "name", align: "left", field: "name", sortable: true },
  { name: "size", label: "size", align: "left", field: "size", sortable: true },
  { name: "enabled", label: "enabled", align: "center", field: "enabled" },
  {
    name: "lastModifiedDate",
    label: "lastModifiedDate",
    align: "left",
    field: "lastModifiedDate",
    sortable: true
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
  const params: Pagination = { page, size: rowsPerPage };
  if (sortBy) {
    params.sortBy = sortBy;
    params.descending = descending;
  }

  filter.superiorId!.value = currentRowId.value ?? null;
  try {
    const res = await retrieveFiles(params, filter);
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

async function enableRow(id: number) {
  try {
    await enableFile(id);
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
    await disableFile(id);
    refresh();
    Notify.create({
      message: t("message.success", { action: t("action.disable") }),
      type: "positive"
    });
  } catch {
    Notify.create({
      message: t("message.error", { action: t("action.enable") }),
      type: "negative"
    });
  }
}

async function showRow(data: FileRecord) {
  row.value = data ? { ...data } : { ...initialValues };

  visible.value = true;
}

function createRow() {
  form.value = { ...initialValues, superiorId: currentRowId.value };
  createVisible.value = true;
}

async function onCreateSubmit() {
  try {
    await createDirectory(currentRowId.value, form.value.name);
    createVisible.value = false;
    Notify.create({
      message: t("message.success", { action: t("action.create") }),
      type: "positive"
    });
    refresh();
  } catch {
    Notify.create({
      message: t("message.error", { action: t("action.create") }),
      type: "negative"
    });
  }
}

function uploadRow() {
  uploadVisible.value = true;
}

function onUploaded() {
  uploadVisible.value = false;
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
    const res = await uploadFile(files[0], currentRowId.value);
    return res.data;
  } catch {
    Notify.create({
      message: t("message.error", { action: t("action.import") }),
      type: "negative"
    });
  }
}

async function downloadRow(id: number) {
  try {
    await downloadFile(id);
    Notify.create({
      message: t("message.success", { action: t("action.download") }),
      type: "positive"
    });
  } catch {
    Notify.create({
      message: t("message.error", { action: t("action.download") }),
      type: "negative"
    });
  }
}

function removeRow(id: number, name: string) {
  Dialog.create({
    title: t("action.remove"),
    message: t("tips.removeWarning", { module: t("page.files"), data: name }),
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
      await removeFile(id);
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

function onSubmit() {
  // Close the dialog after submitting
  uploadVisible.value = false;
}

function onRowClick(evt: Event, row: FileRecord) {
  if (!row.id) return;

  if (row?.directory) {
    currentRowId.value = row.id;
    if (row) {
      expandRows.value.push(row);
    }
    // 设置 filter的superiorId为当前row的id
    filter.superiorId!.value = row?.id;
    refresh();
  } else {
    void showRow(row);
  }
}

function handleBreadcrumbClick(index: number) {
  if (index === -1) {
    // 点击"全部文件夹"，回到根目录
    expandRows.value = [];
    currentRowId.value = null;
  } else {
    // 点击中间层级的面包屑
    // 截断面包屑数组，保留点击位置及之前的部分
    expandRows.value = expandRows.value.slice(0, index + 1);
    currentRowId.value = expandRows.value[index]?.id ?? null;
  }
  filter.superiorId!.value = currentRowId.value;
  refresh();
}
</script>
