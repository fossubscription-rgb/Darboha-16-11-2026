import { Link, useNavigate } from 'react-router-dom'
import { useAdmin } from '../AdminContext'
import { formatPlaceOwner } from '../constants'
import { StatusChip } from '../components/StatusChip'
import { PlaceCoverThumb } from '../components/PlaceCoverThumb'
import { PlaceEditor } from '../components/PlaceEditor'
import { blankPlace } from '../mockData'

export function DaMyPlaces() {
  const { session, store, savePlace, unread } = useAdmin()
  const navigate = useNavigate()
  if (!session) return null

  const mine = store.places.filter((p) => p.createdBy === session.memberId)

  async function create() {
    if (!session) return
    const place = blankPlace(
      session.memberId,
      formatPlaceOwner(session.displayName, session.roleKey),
    )
    place.ownerRoleKey = session.roleKey
    try {
      await savePlace(place, {
        activity: {
          action: 'place.created',
          summary: 'Created a new draft place',
        },
      })
      navigate(`/admin/da/places/${place.id}`)
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Create failed')
    }
  }

  return (
    <div>
      <div className="admin-crumb">Data Analyst / My places</div>
      <div className="admin-page-head">
        <div>
          <h1>My places</h1>
          <p>
            Create and edit your places. You can also edit teammates’ places from
            Team places — ownership always stays with the creator. Tabs: Basics ·
            Access · Photos.
          </p>
        </div>
        <button type="button" className="admin-btn" onClick={() => void create()}>
          New place
        </button>
      </div>
      <div className="admin-panel">
        {mine.length === 0 ? (
          <div className="admin-empty">No places yet — create your first draft.</div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Photo</th>
                <th>Name</th>
                <th>Whose work</th>
                <th>Region</th>
                <th>Status</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {mine.map((p) => (
                <tr key={p.id}>
                  <td className="admin-thumb-cell">
                    <PlaceCoverThumb place={p} />
                  </td>
                  <td>
                    <div className="admin-place-name-cell">
                      <Link to={`/admin/da/places/${p.id}`}>
                        {p.nameEn || 'Untitled'}
                      </Link>
                      {unread.byPlace[p.id]?.length ? (
                        <span
                          className="admin-unread-dot"
                          title="Unread for you"
                          aria-label="Unread"
                        />
                      ) : null}
                    </div>
                  </td>
                  <td>
                    <span className="admin-owner-pill">{p.ownerLabel}</span>
                  </td>
                  <td>{p.region || '—'}</td>
                  <td>
                    <StatusChip status={p.status} />
                  </td>
                  <td>{new Date(p.updatedAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

export function DaTeamPlaces() {
  const { session, store, unread } = useAdmin()
  if (!session) return null
  const team = store.places.filter((p) => p.createdBy !== session.memberId)

  return (
    <div>
      <div className="admin-crumb">Data Analyst / Team places</div>
      <div className="admin-page-head">
        <div>
          <h1>Team places</h1>
          <p>
            Edit coworkers’ places when needed. Each row shows whose work it is —
            ownership does not change when you save.
          </p>
        </div>
      </div>
      <div className="admin-panel">
        {team.length === 0 ? (
          <div className="admin-empty">
            No teammate places yet — the catalogue is empty until someone drafts one.
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Photo</th>
                <th>Name</th>
                <th>Whose work</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {team.map((p) => (
                <tr key={p.id}>
                  <td className="admin-thumb-cell">
                    <PlaceCoverThumb place={p} />
                  </td>
                  <td>
                    <Link to={`/admin/da/places/${p.id}`}>
                      {p.nameEn || 'Untitled'}
                    </Link>
                    {unread.byPlace[p.id]?.length ? (
                      <span
                        className="admin-unread-dot"
                        title="Unread for you"
                        aria-label="Unread"
                      />
                    ) : null}
                  </td>
                  <td>
                    <span className="admin-owner-pill">{p.ownerLabel}</span>
                  </td>
                  <td>
                    <StatusChip status={p.status} />
                  </td>
                  <td>
                    <Link
                      className="admin-btn secondary"
                      to={`/admin/da/places/${p.id}`}
                      style={{
                        display: 'inline-block',
                        padding: '0.35rem 0.7rem',
                        fontSize: '0.82rem',
                      }}
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

export function DaPlaceDetail({ id }: { id: string }) {
  return <PlaceEditor placeId={id} backTo="/admin/da" />
}
