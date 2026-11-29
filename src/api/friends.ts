import { getJson } from './http';

export type Friend = {
  id: string;
  name: string;
  city: string;
  country: string;
  photo: string;
  email: string;
  phone: string;
};

type Raw = {
  login: { uuid: string };
  name: { first: string; last: string };
  location: { city: string; country: string };
  picture: { large: string };
  email: string;
  phone: string;
};

// randomuser.me — генератор тестовых профилей
export async function fetchFriends(count = 40): Promise<Friend[]> {
  const url = `https://randomuser.me/api/?results=${count}&inc=login,name,location,picture,email,phone&noinfo`;
  const res = await getJson<{ results: Raw[] }>(url);
  return res.results
    .map((u) => ({
      id: u.login.uuid,
      name: `${u.name.first} ${u.name.last}`,
      city: u.location.city,
      country: u.location.country,
      photo: u.picture.large,
      email: u.email,
      phone: u.phone,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
