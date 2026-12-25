<script setup lang="ts">
import { Icon } from "@iconify/vue";
import type { TableInstance, FormInstance, FormRules } from "element-plus";
import { dayjs, ElMessage, ElMessageBox } from "element-plus";
import {
  createScheduler,
  modifyScheduler,
  enableScheduler,
  disableScheduler,
  removeScheduler,
  retrieveSchedulers
} from "@/api/scheduler";
import { actionTypes, shceduleStatus, shceduleStatusIcon } from "@/constants";
import type { Filter, Pagination, Scheduler } from "@/types";
import { actionIcon, loadIcon, hasAction } from "@/utils";
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";

const { t } = useI18n();

const saveLoading = ref<boolean>(false);
const visible = ref<boolean>(false);

const loading = ref<boolean>(false);
const datas = ref<Array<Scheduler>>([]);
const total = ref<number>(0);

const tableRef = ref<TableInstance>();
const pagination = reactive<Pagination>({
  page: 1,
  size: 10,
  descending: true
});

const filter = reactive<Filter<Scheduler>>({
  name: { op: "eq", value: undefined }
});

const formRef = ref<FormInstance>();
const initialValues: Scheduler = {
  id: null,
  name: "",
  cronExpression: ""
};
const form = ref<Scheduler>({ ...initialValues });

const rules = reactive<FormRules<typeof form>>({
  name: [
    {
      required: true,
      message: t("placeholder.inputText", { field: t("label.name") }),
      trigger: "blur"
    }
  ]
});

onMounted(async () => {
  await load();
});

/**
 * 分页变化
 * @param value 当前页码
 */
async function pageChange(currentPage: number, pageSize: number) {
  pagination.page = currentPage;
  pagination.size = pageSize;
  await load();
}

/**
 * 加载列表
 */
async function load() {
  loading.value = true;

  try {
    const res = await retrieveSchedulers(pagination, filter);
    datas.value = res.data.content;
    total.value = res.data.page.totalElements;
  } catch {
    datas.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
}

/**
 * 弹出框
 * @param row 数据
 */
function saveRow(row?: Scheduler) {
  form.value = row ? { ...row } : { ...initialValues };

  visible.value = true;
}

/**
 * 启用
 * @param row 数据
 */
async function enableRow(row: Scheduler) {
  const id = row.id;
  if (!id) return;

  try {
    const res = await enableScheduler(id);
    if (res.data) {
      row.enabled = true;
    }
    ElMessage.success(t("message.success", { action: t("action.enable") }));
  } catch {
    ElMessage.error(t("message.error", { action: t("action.enable") }));
  }
}

/**
 * 停用
 * @param row 数据
 */
async function disableRow(row: Scheduler) {
  const id = row.id;
  if (!id) return;

  await ElMessageBox.confirm(t("tips.disableWarning"), t("tips.confirm"), {
    showCancelButton: false,
    confirmButtonType: "danger",
    confirmButtonClass: "w-full",
    confirmButtonText: t("tips.disableButtonText"),
    type: "warning"
  }).then(async () => {
    try {
      const res = await disableScheduler(id);
      if (res.data) {
        row.enabled = false;
      }
      ElMessage.success(t("message.success", { action: t("action.disable") }));
    } catch {
      ElMessage.error(t("message.error", { action: t("action.disable") }));
    }
  });
}

/**
 * 表单提交
 */
async function onSubmit(formEl: FormInstance) {
  if (!formEl) return;

  const valid = await formEl.validate();
  if (valid) {
    saveLoading.value = true;
    try {
      if (form.value.id) {
        await modifyScheduler(form.value.id, form.value);
      } else {
        await createScheduler(form.value);
      }
      visible.value = false;

      ElMessage.success(
        t("message.success", {
          action: form.value.id ? t("action.modify") : t("action.create")
        })
      );
      await load();
    } catch {
      ElMessage.error(
        t("message.error", {
          action: form.value.id ? t("action.modify") : t("action.create")
        })
      );
    } finally {
      saveLoading.value = false;
    }
  }
}

/**
 * 删除
 * @param id 主键
 * @param name 名称
 * @param startTime 开始时间
 */
async function removeRow(id: number, name: string, startTime: string) {
  await ElMessageBox.confirm(
    t("tips.removeWarning", {
      module: t("page.schedulerLogs"),
      data:
        name + " (start: " + dayjs(startTime).format("YYYY-MM-DD HH:mm") + ")"
    }),
    t("tips.confirm"),
    {
      showCancelButton: false,
      confirmButtonType: "danger",
      confirmButtonClass: "w-full",
      confirmButtonText: t("tips.removeButtonText"),
      type: "warning"
    }
  ).then(async () => {
    try {
      await removeScheduler(id);
      await load();
      ElMessage.success(t("message.success", { action: t("action.remove") }));
    } catch {
      ElMessage.error(t("message.error", { action: t("action.remove") }));
    }
  });
}
</script>

<template>
  <ElCard>
    <ElRow :gutter="20" justify="space-between" class="mb-4">
      <ElCol :span="12">
        <ElInput
          v-model="filter.name!.value"
          clearable
          style="width: 240px"
          class="mr-4"
          :placeholder="$t('placeholder.search')"
        >
          <template #prefix>
            <Icon :icon="actionIcon('search')" width="1.25em" height="1.25em" />
          </template>
        </ElInput>
        <ElButton
          title="search"
          plain
          :type="actionTypes['search']"
          @click="load()"
        >
          <Icon :icon="actionIcon('search')" width="1.25em" height="1.25em" />{{
            $t("action.search")
          }}
        </ElButton>
      </ElCol>

      <ElCol :span="12" class="text-right">
        <ElButton
          v-if="hasAction($route.name, 'create')"
          title="create"
          :type="actionTypes['create']"
          @click="saveRow()"
        >
          <Icon :icon="actionIcon('create')" width="1.25em" height="1.25em" />{{
            $t("action.create")
          }}
        </ElButton>
      </ElCol>
    </ElRow>

    <ElTable
      ref="tableRef"
      v-loading="loading"
      :data="datas"
      row-key="id"
      table-layout="auto"
    >
      <ElTableColumn type="selection" />
      <ElTableColumn type="index" :label="$t('label.serial')" width="55" />
      <ElTableColumn prop="name" :label="$t('label.name')" />
      <ElTableColumn
        prop="lastExecuteTime"
        :label="$t('label.lastExecuteTime')"
      >
        <template #default="{ row }">
          {{ dayjs(row.lastExecuteTime).format("YYYY-MM-DD HH:mm") }}
        </template>
      </ElTableColumn>
      <ElTableColumn
        prop="cronExpression"
        :label="$t('label.cronExpression')"
      />
      <ElTableColumn
        prop="status"
        :label="$t('label.status')"
        align="center"
        sortable
      >
        <template #default="{ row }">
          <ElTag v-if="row.status" :type="shceduleStatus[row.status]" round>
            <Icon
              :icon="loadIcon(shceduleStatusIcon[row.status])"
              :class="[row.status === 'RUNNING' ? 'spin' : '', 'mr-1']"
              width="1.25em"
              height="1.25em"
            />
            {{ row.status }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn
        prop="nextExecuteTime"
        :label="$t('label.nextExecuteTime')"
        sortable
      >
        <template #default="{ row }">
          {{ dayjs(row.nextExecuteTime).format("YYYY-MM-DD HH:mm") }}
        </template>
      </ElTableColumn>
      <ElTableColumn prop="enabled" :label="$t('label.enabled')" sortable>
        <template #default="{ row }">
          <ElBadge
            is-dot
            :type="row.enabled ? 'success' : 'info'"
            class="mr-1"
          />
          <ElText :type="row.enabled ? 'success' : 'info'">{{
            row.enabled ? $t("label.yes") : $t("label.no")
          }}</ElText>
        </template>
      </ElTableColumn>
      <ElTableColumn :label="$t('label.actions')" width="270">
        <template #default="{ row }">
          <ElButton
            v-if="hasAction($route.name, 'modify')"
            title="modify"
            :type="actionTypes['modify']"
            link
            @click="saveRow(row)"
          >
            <Icon
              :icon="actionIcon('modify')"
              width="1.25em"
              height="1.25em"
            />{{ $t("action.modify") }}
          </ElButton>
          <ElButton
            v-if="hasAction($route.name, 'remove')"
            title="remove"
            :type="actionTypes['remove']"
            link
            @click="removeRow(row.id, row.name, row.startTime)"
          >
            <Icon
              :icon="actionIcon('remove')"
              width="1.25em"
              height="1.25em"
            />{{ $t("action.remove") }} </ElButton
          ><ElButton
            v-if="row.enabled && hasAction($route.name, 'disable')"
            title="disable"
            :type="actionTypes['disable']"
            link
            @click="disableRow(row)"
          >
            <Icon
              :icon="actionIcon('disable')"
              width="1.25em"
              height="1.25em"
            />{{ $t("action.disable") }}
          </ElButton>
          <ElButton
            v-else-if="hasAction($route.name, 'enable')"
            title="enable"
            :type="actionTypes['enable']"
            link
            @click="enableRow(row)"
          >
            <Icon
              :icon="actionIcon('enable')"
              width="1.25em"
              height="1.25em"
            />{{ $t("action.enable") }}
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <ElPagination
      layout="slot, ->, total, prev, pager, next, sizes"
      @change="pageChange"
      :total="total"
    >
      <template #default>
        {{
          $t("message.selectedTotal", {
            total: tableRef?.getSelectionRows().length
          })
        }}
      </template>
    </ElPagination>
  </ElCard>

  <!-- form -->
  <ElDialog
    v-model="visible"
    :title="form.id ? $t('action.modify') : $t('action.create')"
    :show-close="false"
    width="480"
  >
    <ElForm ref="formRef" :model="form" :rules="rules" label-position="top">
      <ElRow :gutter="20">
        <ElCol>
          <ElFormItem :label="$t('label.name')" prop="name">
            <ElInput
              v-model="form.name"
              :placeholder="
                $t('placeholder.inputText', { field: $t('label.name') })
              "
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol>
          <ElFormItem :label="$t('label.cronExpression')" prop="cronExpression">
            <ElInput
              v-model="form.cronExpression"
              :placeholder="
                $t('placeholder.inputText', {
                  field: $t('label.cronExpression')
                })
              "
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton title="cancel" @click="visible = false">
        <Icon :icon="actionIcon('cancel')" width="1.25em" height="1.25em" />{{
          $t("action.cancel")
        }}
      </ElButton>
      <ElButton
        title="submit"
        type="primary"
        :loading="saveLoading"
        @click="onSubmit(formRef!)"
      >
        <Icon :icon="actionIcon('submit')" width="1.25em" height="1.25em" />
        {{ $t("action.submit") }}
      </ElButton>
    </template>
  </ElDialog>
</template>
