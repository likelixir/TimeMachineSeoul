import type {Evidence} from '../types'

export const evidence:Record<Evidence,[string,string]>={
  verified:['확인','기록에서 직접 읽거나 여러 자료로 대조했습니다.'],
  inferred:['추정','위치나 형태 등 일부를 기록에서 유추했습니다.'],
  illustrative:['체험용 연출','보행과 이해를 위해 보완한 모습입니다.'],
  unknown:['미확인','현재 자료만으로는 판단할 수 없습니다.']
}
export function badge(status:Evidence){
  return `<span class="badge ${status}"><i></i>${evidence[status][0]}</span>`
}
