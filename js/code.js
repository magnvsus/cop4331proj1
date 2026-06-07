const urlBase = '/LAMPAPI';
const extension = 'php';

let userId = 0;
let firstName = '';
let lastName = '';
let lastSearch = '';

document.addEventListener('DOMContentLoaded', initializePage);

function initializePage()
{
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const addContactForm = document.getElementById('addContactForm');
    const searchContactForm = document.getElementById('searchContactForm');
    const editContactForm = document.getElementById('editContactForm');

    if (loginForm)
    {
        loginForm.addEventListener('submit', function(event)
        {
            event.preventDefault();
            doLogin();
        });
        document.getElementById('showRegisterButton').addEventListener('click', showRegister);
    }

    if (registerForm)
    {
        registerForm.addEventListener('submit', function(event)
        {
            event.preventDefault();
            doRegister();
        });
        document.getElementById('showLoginButton').addEventListener('click', showLogin);
    }

    if (addContactForm || searchContactForm || editContactForm)
    {
        readCookie();
    }

    if (addContactForm)
    {
        addContactForm.addEventListener('submit', function(event)
        {
            event.preventDefault();
            addContact();
        });
    }

    if (searchContactForm)
    {
        searchContactForm.addEventListener('submit', function(event)
        {
            event.preventDefault();
            searchContact();
        });
    }

    if (editContactForm)
    {
        editContactForm.addEventListener('submit', function(event)
        {
            event.preventDefault();
            updateContact();
        });

        document.getElementById('cancelEditButton').addEventListener('click', hideEditContact);
        document.getElementById('secondaryCancelEditButton').addEventListener('click', hideEditContact);
        document.getElementById('logoutButton').addEventListener('click', doLogout);
    }
}

function apiPost(endpoint, payload, callback)
{
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${urlBase}/${endpoint}.${extension}`, true);
    xhr.setRequestHeader('Content-type', 'application/json; charset=UTF-8');

    xhr.onreadystatechange = function()
    {
        if (xhr.readyState !== 4)
        {
            return;
        }

        let data = {};
        if (xhr.responseText)
        {
            try
            {
                data = JSON.parse(xhr.responseText);
            }
            catch (err)
            {
                callback(xhr.status, { Error: 'The server returned invalid JSON.' });
                return;
            }
        }

        callback(xhr.status, data);
    };

    xhr.send(JSON.stringify(payload));
}

function value(id)
{
    return document.getElementById(id).value.trim();
}

function setStatus(id, message, isSuccess)
{
    const status = document.getElementById(id);
    if (!status)
    {
        return;
    }

    status.textContent = message;
    status.classList.toggle('success', Boolean(isSuccess));
}

function requireFields(fieldIds, statusId)
{
    for (let i = 0; i < fieldIds.length; i++)
    {
        if (value(fieldIds[i]) === '')
        {
            setStatus(statusId, 'Please fill in all fields.', false);
            document.getElementById(fieldIds[i]).focus();
            return false;
        }
    }

    return true;
}

/* =========================
   LOGIN
========================= */

function doLogin()
{
    userId = 0;
    firstName = '';
    lastName = '';

    if (!requireFields(['loginName', 'loginPassword'], 'loginResult'))
    {
        return;
    }

    setStatus('loginResult', 'Logging in...', true);

    apiPost('Login', {
        Login: value('loginName'),
        Password: value('loginPassword')
    }, function(status, response)
    {
        userId = Number(response.ID || response.UserID || response.userId || 0);

        if (status !== 200 || userId < 1)
        {
            setStatus('loginResult', response.Error || 'User/password combination incorrect.', false);
            return;
        }

        firstName = response.FirstName || response.firstName || '';
        lastName = response.LastName || response.lastName || '';

        saveCookie();
        window.location.href = 'contacts.html';
    });
}

/* =========================
   COOKIES
========================= */

function saveCookie()
{
    const minutes = 20;
    const expires = new Date(Date.now() + (minutes * 60 * 1000)).toUTCString();
    const cookieOptions = `expires=${expires}; path=/; SameSite=Lax`;

    document.cookie = `firstName=${encodeURIComponent(firstName)}; ${cookieOptions}`;
    document.cookie = `lastName=${encodeURIComponent(lastName)}; ${cookieOptions}`;
    document.cookie = `userId=${encodeURIComponent(userId)}; ${cookieOptions}`;
}

function getCookie(name)
{
    const cookies = document.cookie.split(';');

    for (let i = 0; i < cookies.length; i++)
    {
        const pair = cookies[i].trim().split('=');
        if (pair[0] === name)
        {
            return decodeURIComponent(pair.slice(1).join('='));
        }
    }

    return '';
}

function readCookie()
{
    firstName = getCookie('firstName');
    lastName = getCookie('lastName');
    userId = Number(getCookie('userId') || 0);

    if (userId < 1)
    {
        window.location.href = 'index.html';
        return;
    }

    const userName = document.getElementById('userName');
    if (userName)
    {
        userName.textContent = `Logged in as ${firstName} ${lastName}`.trim();
    }
}

function doLogout()
{
    userId = 0;
    firstName = '';
    lastName = '';

    document.cookie = 'firstName=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    document.cookie = 'lastName=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    document.cookie = 'userId=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';

    window.location.href = 'index.html';
}

/* =========================
   REGISTER
========================= */

function showLogin()
{
    document.getElementById('registerDiv').hidden = true;
    document.getElementById('loginDiv').hidden = false;
    setStatus('registerResult', '', false);
}

function showRegister()
{
    document.getElementById('loginDiv').hidden = true;
    document.getElementById('registerDiv').hidden = false;
    setStatus('loginResult', '', false);
}

function doRegister()
{
    const fields = ['registerFirstName', 'registerLastName', 'registerLogin', 'registerPassword'];
    if (!requireFields(fields, 'registerResult'))
    {
        return;
    }

    setStatus('registerResult', 'Creating account...', true);

    apiPost('Register', {
        FirstName: value('registerFirstName'),
        LastName: value('registerLastName'),
        Login: value('registerLogin'),
        Password: value('registerPassword')
    }, function(status, response)
    {
        if (status === 200 || status === 201)
        {
            setStatus('registerResult', 'Account created. You can log in now.', true);
            document.getElementById('loginName').value = value('registerLogin');
            document.getElementById('registerForm').reset();
            showLogin();
            setStatus('loginResult', 'Account created. Sign in with your new username.', true);
            return;
        }

        setStatus('registerResult', response.Error || 'Registration failed.', false);
    });
}

/* =========================
   ADD CONTACT
========================= */

function addContact()
{
    const fields = ['contactFirstName', 'contactLastName', 'contactPhone', 'contactEmail'];
    if (!requireFields(fields, 'contactAddResult'))
    {
        return;
    }

    setStatus('contactAddResult', 'Adding contact...', true);

    apiPost('AddContact', {
        UserID: userId,
        FirstName: value('contactFirstName'),
        LastName: value('contactLastName'),
        Phone: value('contactPhone'),
        Email: value('contactEmail')
    }, function(status, response)
    {
        if (status === 200 || status === 201)
        {
            document.getElementById('addContactForm').reset();
            setStatus('contactAddResult', 'Contact added.', true);

            if (lastSearch !== '')
            {
                searchContact(lastSearch);
            }
            return;
        }

        setStatus('contactAddResult', response.Error || 'Unable to add contact.', false);
    });
}

/* =========================
   SEARCH CONTACT
========================= */

function searchContact(searchOverride)
{
    const searchText = typeof searchOverride === 'string' ? searchOverride : value('searchText');

    setStatus('contactSearchResult', '', false);
    document.getElementById('contactList').innerHTML = '';

    if (searchText.trim() === '')
    {
        setStatus('contactSearchResult', 'Please enter a search term.', false);
        document.getElementById('searchText').focus();
        return;
    }

    lastSearch = searchText.trim();
    document.getElementById('searchText').value = lastSearch;
    setStatus('contactSearchResult', 'Searching contacts...', true);

    apiPost('SearchContact', {
        UserID: userId,
        Search: lastSearch
    }, function(status, response)
    {
        const contacts = Array.isArray(response.Results) ? response.Results : [];

        if (status !== 200 || contacts.length === 0)
        {
            setStatus('contactSearchResult', response.Error || 'No contacts found.', false);
            return;
        }

        setStatus('contactSearchResult', `${contacts.length} contact${contacts.length === 1 ? '' : 's'} found.`, true);
        renderContacts(contacts);
    });
}

function renderContacts(contacts)
{
    const contactList = document.getElementById('contactList');
    contactList.innerHTML = '';

    contacts.forEach(function(contact)
    {
        const card = document.createElement('article');
        card.className = 'contact-card';

        const details = document.createElement('div');

        const name = document.createElement('h3');
        name.textContent = `${contact.FirstName || ''} ${contact.LastName || ''}`.trim();

        const phone = document.createElement('p');
        phone.textContent = contact.Phone || '';

        const email = document.createElement('a');
        email.href = contact.Email ? `mailto:${contact.Email}` : '#';
        email.textContent = contact.Email || '';

        details.appendChild(name);
        details.appendChild(phone);
        details.appendChild(email);

        const actions = document.createElement('div');
        actions.className = 'card-actions';

        const editButton = document.createElement('button');
        editButton.type = 'button';
        editButton.className = 'secondary-button compact';
        editButton.textContent = 'Edit';
        editButton.addEventListener('click', function()
        {
            showEditContact(contact);
        });

        const deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.className = 'danger-button compact';
        deleteButton.textContent = 'Delete';
        deleteButton.addEventListener('click', function()
        {
            deleteContact(contact.ContactID);
        });

        actions.appendChild(editButton);
        actions.appendChild(deleteButton);

        card.appendChild(details);
        card.appendChild(actions);
        contactList.appendChild(card);
    });
}

/* =========================
   DELETE CONTACT
========================= */

function deleteContact(contactId)
{
    if (!window.confirm('Delete this contact?'))
    {
        return;
    }

    setStatus('contactSearchResult', 'Deleting contact...', true);

    apiPost('DeleteContact', {
        UserID: userId,
        ContactID: Number(contactId)
    }, function(status, response)
    {
        if (status === 200 || status === 204)
        {
            setStatus('contactSearchResult', 'Contact deleted.', true);
            searchContact(lastSearch);
            return;
        }

        setStatus('contactSearchResult', response.Error || 'Unable to delete contact.', false);
    });
}

/* =========================
   EDIT / UPDATE CONTACT
========================= */

function showEditContact(contact)
{
    document.getElementById('editContactID').value = contact.ContactID;
    document.getElementById('editFirstName').value = contact.FirstName || '';
    document.getElementById('editLastName').value = contact.LastName || '';
    document.getElementById('editPhone').value = contact.Phone || '';
    document.getElementById('editEmail').value = contact.Email || '';

    const dialog = document.getElementById('editContactDialog');
    if (dialog.showModal)
    {
        dialog.showModal();
    }
    else
    {
        dialog.setAttribute('open', 'open');
    }
}

function hideEditContact()
{
    const dialog = document.getElementById('editContactDialog');
    if (dialog.close)
    {
        dialog.close();
    }
    else
    {
        dialog.removeAttribute('open');
    }
}

function updateContact()
{
    const fields = ['editFirstName', 'editLastName', 'editPhone', 'editEmail'];
    if (!requireFields(fields, 'contactSearchResult'))
    {
        return;
    }

    setStatus('contactSearchResult', 'Saving contact...', true);

    apiPost('UpdateContact', {
        UserID: userId,
        ContactID: Number(value('editContactID')),
        FirstName: value('editFirstName'),
        LastName: value('editLastName'),
        Phone: value('editPhone'),
        Email: value('editEmail')
    }, function(status, response)
    {
        if (status === 200 || status === 201)
        {
            hideEditContact();
            setStatus('contactSearchResult', 'Contact updated.', true);
            searchContact(lastSearch);
            return;
        }

        setStatus('contactSearchResult', response.Error || 'Unable to update contact.', false);
    });
}
